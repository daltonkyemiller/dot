import type { Agent, PluginAPI } from '@ampcode/plugin'
import { roleCatalog } from './skills/working-with-evidence/references/role-catalog'

export const description =
	'Adds evidence-led workflows, subscription-safe role agents, bounded reviews, and opt-in task-scoped completion loops.'

const MAX_CONTINUATIONS = 5
const CONTINUATION_PREFIX = 'Harness completion follow-up: '
const CHILD_INSTRUCTIONS = [
	'Work only on the supplied assignment and actual target. Load harness:working-with-evidence for engineering policy.',
	'Do not delegate, create child agents, activate completion loops, or launch agent CLIs. Return unresolved product decisions to the parent before implementing the affected behavior.',
	'Preserve the selected workflow and task-wide review budget. No commits, pushes, publication, deployment, provider changes, or paid fallback unless explicitly authorized in the assignment.',
	'Before reporting a tool unavailable, discover Executor (executor.sh), search its app/tool map, and describe matching schemas. Missing discovery is a gap, not proof of absence.',
	'Report exact candidate/target identity and executed evidence; unavailable or wrong-target checks are not passes.',
].join('\n')
const CHILD_TOOLS = [
	'Read', 'shell_command', 'shell_command_status', 'shell_command_kill',
	'web_search', 'read_web_page', 'view_media', 'skill', 'mcp__*',
] as const

type Checkpoint = {
	readonly turnID: string
	readonly status: 'continue' | 'complete' | 'waiting' | 'blocked'
	readonly detail: string
}

type CompletionLoop = {
	readonly taskID: string
	readonly plan: string
	readonly continuations: number
	readonly reviewLaunchesUsed: number
	readonly checkpoint: Checkpoint
	readonly continuation: { readonly phase: 'running' } | { readonly phase: 'queued'; readonly message: string }
}

function requiredText(input: Record<string, unknown>, field: string): string {
	const value = input[field]
	if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} must be nonempty text.`)
	return value
}

const workflowCommands = [
	{
		id: 'mvp',
		title: 'MVP: build fast, review later',
		request: 'Use MVP workflow for the current task. Defer independent review until I ask for it.',
	},
	{
		id: 'standard',
		title: 'Standard: bounded review',
		request: 'Use Standard workflow for the current task.',
	},
	{
		id: 'rigorous',
		title: 'Rigorous: challenge and validate',
		request: 'Use Rigorous workflow for the current task.',
	},
	{
		id: 'review-deferred',
		title: 'Review deferred work now',
		request: 'Review the deferred work now using the shared engineering workflow. Establish the actual artifact and review scope first.',
	},
]

export default async function (amp: PluginAPI) {
	const loops = new Map<string, CompletionLoop>()
	const turns = new Map<string, string>()
	const agents = new Map<string, Agent>()
	for (const role of roleCatalog) {
		if (role.execution !== 'custom') continue
		agents.set(role.name, amp.createAgent({
			name: `harness-${role.name}`, model: role.model,
			reasoningEffort: role.reasoningEffort, features: [],
			tools: role.name === 'worker' ? [...CHILD_TOOLS, 'apply_patch', 'create_file', 'edit_file'] : CHILD_TOOLS,
			instructions: `${CHILD_INSTRUCTIONS}\n${role.instructions}`,
		}))
	}

	await amp.registerSkill({ path: 'skills/working-with-evidence' })
	await amp.registerSkill({ path: 'skills/using-amp-harness' })

	amp.registerTool({
		name: 'role_agent',
		description: 'Catalog/prepare role assignments without launching. Launch starts a custom GPT child on this executor and workspace, returning its thread ID immediately; use native thread status/read/wait tools for results. Claude roles, including the Opus worker, prepare a native Claude Code launch preset preserving subscription routing; launch refuses them. Prepare/launch require the complete assignment and reported review usage. A failed launch may have created a child: inspect the returned ID or thread state before retrying. Does not verify subscription access, candidate fingerprints, evidence, or review counts from other tools.',
		inputSchema: {
			type: 'object',
			properties: {
				operation: { type: 'string', enum: ['catalog', 'prepare', 'launch'] },
				role: { type: 'string', enum: roleCatalog.map((role) => role.name) },
				request: { type: 'string', description: 'Assigned task and non-goals.' },
				scope: { type: 'string', description: 'Owned files/contracts and permitted writes.' },
				candidate: { type: 'string', description: 'Exact baseline, dirty-state snapshot, content fingerprint, and evidence locations.' },
				target: { type: 'string', description: 'Actual machine/environment and required checks. No silent target substitution.' },
				workspaceRoot: { type: 'string', description: 'Absolute workspace path. Custom launch requires the current plugin workspace; Claude review uses its isolated snapshot.' },
				acceptance: { type: 'string', description: 'Observable acceptance checks and authorized delivery endpoint.' },
				workflow: { type: 'string', enum: ['MVP', 'Standard', 'Rigorous'] },
				isIndependentReview: { type: 'boolean', description: 'True when this assignment supplies independent review, including an oracle review. Reviewer/evidence-auditor always count.' },
				reviewLaunchesUsed: { type: 'integer', minimum: 0, description: 'Total launches already used by this task through every route.' },
				reviewLaunchBudget: { type: 'integer', minimum: 0, description: 'Task-wide cap: MVP 0, Standard at most 2, Rigorous at most 3. Rechecks remain conditional on policy.' },
			},
			required: ['operation'], additionalProperties: false,
		},
		async execute(input, context) {
			if (input.operation === 'catalog') return JSON.stringify(roleCatalog)
			if (input.operation !== 'prepare' && input.operation !== 'launch') throw new Error('Unknown role operation.')
			if (await context.thread.parentThreadID()) throw new Error('Role delegation is available only in the owning top-level thread.')
			const role = roleCatalog.find((role) => role.name === input.role)
			if (!role) throw new Error('Unknown role. Read catalog for available roles; no fallback is enabled.')
			const assignment = {
				request: requiredText(input, 'request'), scope: requiredText(input, 'scope'),
				candidate: requiredText(input, 'candidate'), target: requiredText(input, 'target'),
				workspaceRoot: requiredText(input, 'workspaceRoot'), acceptance: requiredText(input, 'acceptance'),
			}
			const workflow = input.workflow
			if (workflow !== 'MVP' && workflow !== 'Standard' && workflow !== 'Rigorous') throw new Error('Supply the selected workflow.')
			const reviewLaunchesUsed = input.reviewLaunchesUsed
			const reviewLaunchBudget = input.reviewLaunchBudget
			const maximum = { MVP: 0, Standard: 2, Rigorous: 3 }[workflow]
			if (typeof reviewLaunchesUsed !== 'number' || !Number.isSafeInteger(reviewLaunchesUsed) || reviewLaunchesUsed < 0 ||
				typeof reviewLaunchBudget !== 'number' || !Number.isSafeInteger(reviewLaunchBudget) || reviewLaunchBudget < 0 || reviewLaunchBudget > maximum) {
				throw new Error('Supply nonnegative integer review usage and a budget within the selected workflow cap.')
			}
			if (typeof input.isIndependentReview !== 'boolean') throw new Error('Declare whether this assignment is independent review.')
			const isReview = input.isIndependentReview || role.name === 'reviewer' || role.name === 'evidence-auditor'
			if (isReview && reviewLaunchesUsed >= reviewLaunchBudget) throw new Error('Independent review is deferred or its launch budget is exhausted.')
			const prompt = [
				CHILD_INSTRUCTIONS, role.instructions,
				`Assignment: ${JSON.stringify(assignment)}`,
				`Workflow: ${workflow}. Review launches before this assignment: ${reviewLaunchesUsed}/${reviewLaunchBudget}. This assignment counts as review: ${isReview}.`,
			].join('\n\n')
			if (input.operation === 'prepare') return JSON.stringify({
				status: 'prepared-not-launched', role: role.name, execution: role.execution,
				...(role.execution === 'native' ? { native: {
					agent_mode: role.model, features: role.features, prompt,
					intent: isReview ? 'independent-review' : 'delegation',
				} } : { model: role.model, reasoningEffort: role.reasoningEffort, features: [], prompt }),
				reviewLaunchesUsed, reviewLaunchBudget,
			})
			if (role.execution === 'native') throw new Error('Claude roles require native create_thread using the prepared preset. No raw Anthropic fallback is enabled.')
			const workspace = amp.system.workspaceRoot
			if (!workspace || amp.helpers.filePathFromURI(workspace) !== assignment.workspaceRoot) throw new Error('Custom launch requires the current plugin workspace. Use a plugin executor attached to the exact snapshot; this API cannot select another working directory.')
			const agent = agents.get(role.name)
			if (!agent) throw new Error('Custom role route unavailable. No fallback is enabled.')
			if (context.signal.aborted) throw new Error('Role launch cancelled before creating a child.')
			const child = await agent.createThread({ parentThreadID: context.thread.id, executor: 'local', visibility: 'private', multiplayerTTLSeconds: null })
			try {
				if (context.signal.aborted) {
					await child.cancel()
					throw new Error('Parent cancelled before dispatch.')
				}
				await child.appendUserMessage({ type: 'user-message', content: prompt })
			} catch (error) {
				throw new Error(`Child ${child.id} was created but dispatch failed or is unknown. Inspect it before retrying. ${String(error)}`)
			}
			return JSON.stringify({ status: 'launched', threadID: child.id, role: role.name,
				requested: { model: role.model, reasoningEffort: role.reasoningEffort, features: [], workspaceRoot: assignment.workspaceRoot, executor: 'local' },
				reviewLaunchesUsed: reviewLaunchesUsed + Number(isReview), reviewLaunchBudget,
				note: 'Background child launched, not completed. Verify resolved model and target from runtime receipts. Do not repeat launch to check progress.',
			})
		},
	})

	amp.registerTool({
		name: 'task_completion',
		description: 'Manage an opt-in completion loop. Start only when the user asks to keep going until done; start requires their confirmation. Checkpoint before ending each armed turn: continue with a concrete next action, complete with final-candidate evidence, waiting for a decision/approval/event, or blocked with the gap. Status is read-only. Stop disarms immediately. Never reset review counts or treat this as permission for external actions.',
		inputSchema: {
			type: 'object',
			properties: {
				operation: { type: 'string', enum: ['start', 'checkpoint', 'status', 'stop'] },
				plan: { type: 'string', description: 'Start: agreed goal, acceptance checks, actual target, authorized delivery endpoint, selected workflow and total review launch budget. Scope is frozen for this loop.' },
				taskID: { type: 'string', description: 'Checkpoint: taskID returned by start/status.' },
				turnID: { type: 'string', description: 'Start/checkpoint: current turnID from status or startup context; stale turns are rejected.' },
				status: { type: 'string', enum: ['continue', 'complete', 'waiting', 'blocked'] },
				detail: { type: 'string', description: 'Checkpoint: evidence and remaining work; for continue, name the next authorized action. For complete, cite executed acceptance checks on the final candidate.' },
				reviewLaunchesUsed: { type: 'integer', minimum: 0, description: 'Start/checkpoint: total review launches already used for this task, including before arming. Never decreases.' },
			},
			required: ['operation'],
			additionalProperties: false,
		},
		async execute(input, context) {
			const threadID = context.thread.id
			const turnID = turns.get(threadID)
			const loop = loops.get(threadID)
			if (input.operation === 'status') return JSON.stringify({ turnID, loop: loop ?? null, maxContinuations: MAX_CONTINUATIONS })
			if (input.operation === 'stop') {
				loops.delete(threadID)
				turns.delete(threadID)
				return 'Completion loop stopped. No automatic follow-up will be sent.'
			}
			if (await context.thread.parentThreadID()) throw new Error('Completion loops are available only in the owning top-level thread.')
			if (!turnID || input.turnID !== turnID || turns.get(threadID) !== turnID || context.signal.aborted) throw new Error('Stale or cancelled turn. Read status before updating the loop.')
			const reviewLaunchesUsed = input.reviewLaunchesUsed
			if (typeof reviewLaunchesUsed !== 'number' || !Number.isInteger(reviewLaunchesUsed) || reviewLaunchesUsed < 0) throw new Error('reviewLaunchesUsed must be a nonnegative integer.')
			if (input.operation === 'start') {
				if (loop) throw new Error('A task is already armed. Checkpoint or stop it; do not reset its budget.')
				const plan = requiredText(input, 'plan')
				const approved = await context.ui.confirm({
					title: 'Keep going until this task is done?',
					message: `${plan}\n\nAllow up to ${MAX_CONTINUATIONS} automatic follow-up turns (normal model charges apply). Reviews already used: ${reviewLaunchesUsed}. No additional action permissions. Stop/cancel or a new user request disarms this loop.`,
				})
				if (!approved || context.signal.aborted || turns.get(threadID) !== turnID) return 'Completion loop not started.'
				if (loops.has(threadID)) throw new Error('Another loop was started while confirmation was open.')
				const started: CompletionLoop = {
					taskID: crypto.randomUUID(), plan, continuations: 0, reviewLaunchesUsed,
					checkpoint: { turnID, status: 'continue', detail: 'Resolve any open decisions, then execute and verify the agreed task. Checkpoint waiting before asking for user input.' },
					continuation: { phase: 'running' },
				}
				loops.set(threadID, started)
				return JSON.stringify(started)
			}
			if (input.operation !== 'checkpoint') throw new Error('Unknown completion operation.')
			if (!loop || input.taskID !== loop.taskID) throw new Error('No matching armed task. Read status; starting requires user confirmation.')
			if (reviewLaunchesUsed < loop.reviewLaunchesUsed) throw new Error('Review launch usage cannot decrease across continuations.')
			const status = input.status
			if (status !== 'continue' && status !== 'complete' && status !== 'waiting' && status !== 'blocked') throw new Error('Invalid checkpoint status.')
			const updated: CompletionLoop = { ...loop, reviewLaunchesUsed, checkpoint: { turnID, status, detail: requiredText(input, 'detail') } }
			loops.set(threadID, updated)
			return JSON.stringify(updated)
		},
	})

	amp.registerCommand('stop-loop', { title: 'Stop completion loop', category: 'Harness' }, async (context) => {
		if (!context.thread) return
		loops.delete(context.thread.id)
		turns.delete(context.thread.id)
		await context.ui.notify('Completion loop stopped; this does not cancel work already running. Use Stop to cancel the current turn.')
	})

	for (const command of workflowCommands) {
		amp.registerCommand(command.id, { title: command.title, category: 'Harness' }, async (context) => {
			if (!context.thread) {
				await context.ui.notify('Open a thread and send a task before selecting its workflow.')
				return
			}

			await context.thread.appendUserMessage({ type: 'user-message', content: command.request })
		})
	}

	amp.on('agent.start', async (event, context) => {
		const threadID = context.thread.id
		const loop = loops.get(threadID)
		if (turns.get(threadID) === String(event.id)) return {}
		turns.set(threadID, String(event.id))
		const parentThreadID = await context.thread.parentThreadID()
		if (turns.get(threadID) !== String(event.id)) return {}
		if (event.changesWorkflow || parentThreadID) {
			loops.delete(threadID)
			turns.delete(threadID)
			return {}
		}
		const isExpectedContinuation = loop?.continuation.phase === 'queued' && event.message === loop.continuation.message
		if (event.message.startsWith(CONTINUATION_PREFIX) && !isExpectedContinuation) {
			loops.delete(threadID)
			turns.delete(threadID)
			await context.thread.cancel()
			return {}
		}
		if (loop && !isExpectedContinuation) {
			loops.delete(threadID)
			await context.ui.notify('New user request: automatic continuation disarmed. The previous task record remains in the transcript; re-confirm before resuming.')
		}
		const armedLoop = loops.get(threadID)
		if (armedLoop) loops.set(threadID, { ...armedLoop, continuation: { phase: 'running' } })
		const activeLoop = loops.get(threadID)

		return {
			message: {
				content: [
					'For nontrivial engineering, load harness:working-with-evidence for the shared workflow/evidence/design policies, and harness:using-amp-harness for native Amp routing.',
					'Respect current task intent and bounded review budgets. MVP/review-later defers independent review, not focused validation. No automatic review-until-clean.',
					'Normal Task subagents inherit the parent model; use the native child-thread route for another model or a Claude subscription reviewer. User scope, no-delegation instructions, safety, and billing preferences win.',
					'Prove the agreed outcome on the exact candidate and actual target. Missing, failing, stale, or wrong-target evidence is a gap, never a pass. Questions, prose, and fully specified trivial edits need no independent review.',
					'Finish the agreed scope, not just the current phase. For nontrivial builds, resolve product decisions before implementation; discover facts yourself. Explicit deep grilling continues until shared understanding.',
					'Only when the user requests automatic continuation, load harness:using-amp-harness and discover task_completion. Checkpoint waiting before asking for decisions, approvals, or external events; do not continue past those gates.',
					`Completion context: ${JSON.stringify({ turnID: String(event.id), loop: activeLoop ?? null, maxContinuations: MAX_CONTINUATIONS })}`,
				].join('\n'),
			},
		}
	})

	amp.on('agent.end', async (event, context) => {
		const threadID = context.thread.id
		const loop = loops.get(threadID)
		if (turns.get(threadID) !== String(event.id)) return
		if (!loop) {
			turns.delete(threadID)
			return
		}
		const parentThreadID = await context.thread.parentThreadID()
		if (loops.get(threadID) !== loop || turns.get(threadID) !== String(event.id)) return
		if (event.status !== 'done' || parentThreadID) {
			loops.delete(threadID)
			turns.delete(threadID)
			return
		}
		if (loop.continuation.phase === 'queued') return
		if (loop.checkpoint.status !== 'continue') {
			loops.delete(threadID)
			turns.delete(threadID)
			return
		}
		if (loop.continuations >= MAX_CONTINUATIONS) {
			loops.delete(threadID)
			turns.delete(threadID)
			await context.ui.notify('Completion loop budget exhausted. Task is incomplete, not passed. Read the last task record for remaining work; resuming requires a new confirmation and preserves review usage.')
			return
		}
		const userMessage = [
			`${CONTINUATION_PREFIX}${loop.taskID}, follow-up ${loop.continuations + 1}/${MAX_CONTINUATIONS}.`,
			`Agreed task: ${loop.plan}`,
			`Last checkpoint (turn ${loop.checkpoint.turnID}): ${loop.checkpoint.detail}`,
			loop.checkpoint.turnID === String(event.id) ? 'A checkpoint was recorded for the ending turn.' : 'No checkpoint was recorded for the ending turn. Reconcile its outcome before doing more work; checkpoint waiting if it asked for user input or approval.',
			`Review launches already used: ${loop.reviewLaunchesUsed}. Preserve the task-wide review budget and selected workflow; do not spawn reviews just because this is another turn.`,
			'First check whether a decision, approval, external event, or unavailable capability blocks progress. If so, checkpoint waiting/blocked and stop. Otherwise perform the next authorized action, validate the final candidate, and checkpoint before ending. A recap or clean review alone is not completion. Do not expand scope or permissions.',
		].join('\n')
		loops.set(threadID, { ...loop, continuation: { phase: 'queued', message: userMessage }, continuations: loop.continuations + 1 })
		return { action: 'continue', userMessage, maxContinuations: MAX_CONTINUATIONS }
	})
}
