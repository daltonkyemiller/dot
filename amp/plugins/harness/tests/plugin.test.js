import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import plugin from '../index.ts'

async function createHarness(parentThreadID = null) {
	const handlers = new Map()
	const skills = []
	const commands = new Map()
	const tools = new Map()
	const notifications = []
	const confirmations = []
	const cancellations = []
	const agents = []
	const launches = []
	const childMessages = []
	const child = {
		id: 'T-role-child',
		async appendUserMessage(message) { childMessages.push(message) },
		async cancel() { cancellations.push(this.id) },
	}
	const context = {
		thread: { id: 'T-test', parentThreadID: async () => parentThreadID, async cancel() { cancellations.push(this.id) } },
		signal: new AbortController().signal,
		ui: {
			async notify(message) { notifications.push(message) },
			async confirm(options) { confirmations.push(options); return true },
		},
	}
	await plugin({
		system: { workspaceRoot: 'file:///test/workspace' },
		helpers: { filePathFromURI: (uri) => new URL(uri).pathname },
		createAgent(config) {
			agents.push(config)
			return { async createThread(options) { launches.push({ config, options }); return child } }
		},
		async registerSkill({ path }) {
			const content = await readFile(new URL(`../${path}/SKILL.md`, import.meta.url), 'utf8')
			skills.push(content)
		},
		registerCommand(id, options, handler) {
			commands.set(id, handler)
		},
		registerTool(tool) {
			tools.set(tool.name, tool)
		},
		on(event, handler) {
			handlers.set(event, handler)
		},
	})
	return {
		skills, commands, tools, context, notifications, confirmations, cancellations,
		agents, launches, childMessages, child,
		role: (input) => tools.get('role_agent').execute(input, context),
		start: (event = {}) => handlers.get('agent.start')({ id: 'turn-1', message: 'Implement a behavior change', ...event }, context),
		end: (event = {}) => handlers.get('agent.end')({ id: 'turn-1', status: 'done', ...event }, context),
		call: (input) => tools.get('task_completion').execute(input, context),
	}
}

async function startTurn(parentThreadID, changesWorkflow) {
	const harness = await createHarness(parentThreadID)
	return { ...harness, result: await harness.start({ changesWorkflow }) }
}

async function arm(harness, overrides = {}) {
	return JSON.parse(await harness.call({
		operation: 'start', turnID: 'turn-1', reviewLaunchesUsed: 1,
		plan: 'Fix cancellation on the local Mac; reproduce then pass the same scenario on the final candidate. Local edits only. Standard: two review launches total, one already used.',
		...overrides,
	}))
}

const assignment = {
	operation: 'prepare', role: 'worker', request: 'Fix the assigned cancellation bug; no refactors.',
	scope: 'src/queue.ts and its public tests only', candidate: 'HEAD baseline plus dirty snapshot sha256:123; logs in evidence/',
	target: 'Local Mac test runner', workspaceRoot: '/test/workspace', acceptance: 'Original repro passes; local edits only.',
	workflow: 'Standard', isIndependentReview: false, reviewLaunchesUsed: 0, reviewLaunchBudget: 2,
}

describe('subscription-safe role agents', () => {
	test('registers only read-only Sol planning/review agents without premium features, edit tools, or delegation tools', async () => {
		const harness = await createHarness()
		expect(harness.agents.map(({ name, model, reasoningEffort, features }) => ({ name, model, reasoningEffort, features }))).toEqual([
			{ name: 'harness-evidence-auditor', model: 'openai/gpt-6.1-sol', reasoningEffort: 'high', features: [] },
			{ name: 'harness-oracle', model: 'openai/gpt-6.1-sol', reasoningEffort: 'high', features: [] },
		])
		for (const agent of harness.agents) {
			expect(agent.omitDefaultSystemPrompt).not.toBe(true)
			expect(agent.tools).toContain('mcp__*')
			for (const tool of ['Task', 'create_thread', 'plugin__*', 'task_completion', 'role_agent']) expect(agent.tools).not.toContain(tool)
			for (const tool of ['apply_patch', 'create_file', 'edit_file']) expect(agent.tools).not.toContain(tool)
		}
		expect(harness.skills[1]).toContain('  - role_agent')
	})

	test('catalog and prepared Claude assignments do not launch or substitute raw Anthropic models', async () => {
		const harness = await createHarness()
		expect(JSON.parse(await harness.role({ operation: 'catalog' }))).toHaveLength(10)
		for (const [role, model, effort] of [
			['scout', 'haiku', 'low'], ['researcher', 'sonnet', 'medium'], ['delegate', 'sonnet', 'medium'],
			['worker', 'opus', 'high'], ['reviewer', 'opus', 'high'], ['designer', 'opus', 'high'], ['claude-code', 'opus', 'high'], ['claude-code-writer', 'sonnet', 'medium'],
		]) {
			const prepared = JSON.parse(await harness.role({ ...assignment, role }))
			expect(prepared.status).toBe('prepared-not-launched')
			expect(prepared.native.agent_mode).toBe('external-agent:claude-code')
			expect(prepared.native.features).toEqual([`model:claude-${model}-5-5`, `effort:${effort}`])
			expect(prepared.native.prompt).toContain(assignment.candidate)
			expect(prepared.native.prompt).toContain(assignment.acceptance)
			expect(prepared.native.intent).toBe(role === 'reviewer' ? 'independent-review' : 'delegation')
		}
		for (const role of ['worker', 'reviewer']) await expect(harness.role({ ...assignment, role, operation: 'launch' })).rejects.toThrow('native create_thread')
		expect(harness.launches).toEqual([])
	})

	test('launch dispatches the exact review assignment to a private local Sol child and returns a background receipt', async () => {
		const harness = await createHarness()
		const receipt = JSON.parse(await harness.role({ ...assignment, operation: 'launch', role: 'oracle', isIndependentReview: true, reviewLaunchesUsed: 1 }))
		expect(receipt.status).toBe('launched')
		expect(receipt.threadID).toBe('T-role-child')
		expect(receipt.reviewLaunchesUsed).toBe(2)
		expect(receipt.requested).toEqual({ model: 'openai/gpt-6.1-sol', reasoningEffort: 'high', features: [], workspaceRoot: '/test/workspace', executor: 'local' })
		expect(harness.launches[0].options).toEqual({ parentThreadID: 'T-test', executor: 'local', visibility: 'private', multiplayerTTLSeconds: null })
		const prompt = harness.childMessages[0].content
		for (const value of [assignment.scope, assignment.candidate, assignment.target, assignment.acceptance, 'Do not delegate', 'Executor (executor.sh)', '1/2']) expect(prompt).toContain(value)
	})

	test('rejects missing contracts, unknown roles, wrong workspaces, child recursion, and cancellation before launch', async () => {
		const harness = await createHarness()
		for (const field of ['request', 'scope', 'candidate', 'target', 'workspaceRoot', 'acceptance']) {
			await expect(harness.role({ ...assignment, operation: 'launch', [field]: '' })).rejects.toThrow(field)
		}
		await expect(harness.role({ ...assignment, role: 'unknown' })).rejects.toThrow('Unknown role')
		await expect(harness.role({ ...assignment, operation: 'launch', role: 'oracle', workspaceRoot: '/other/snapshot' })).rejects.toThrow('current plugin workspace')
		const childHarness = await createHarness('T-parent')
		await expect(childHarness.role(assignment)).rejects.toThrow('top-level')
		const controller = new AbortController()
		controller.abort()
		harness.context.signal = controller.signal
		await expect(harness.role({ ...assignment, operation: 'launch', role: 'oracle' })).rejects.toThrow('cancelled')
		expect(harness.launches).toEqual([])
	})

	test('defers independent review in MVP and refuses exhausted or inflated budgets without blocking MVP implementation', async () => {
		const harness = await createHarness()
		for (const role of ['reviewer', 'evidence-auditor']) {
			await expect(harness.role({ ...assignment, role, workflow: 'MVP', reviewLaunchBudget: 0 })).rejects.toThrow('deferred')
			await expect(harness.role({ ...assignment, role, reviewLaunchesUsed: 2 })).rejects.toThrow('exhausted')
		}
		await expect(harness.role({ ...assignment, role: 'oracle', isIndependentReview: true, reviewLaunchesUsed: 2 })).rejects.toThrow('exhausted')
		await expect(harness.role({ ...assignment, reviewLaunchBudget: 3 })).rejects.toThrow('workflow cap')
		await expect(harness.role({ ...assignment, reviewLaunchesUsed: -1 })).rejects.toThrow('nonnegative')
		const mvp = JSON.parse(await harness.role({ ...assignment, workflow: 'MVP', reviewLaunchBudget: 0 }))
		expect(mvp.status).toBe('prepared-not-launched')
		expect(mvp.native.features).toEqual(['model:claude-opus-5-5', 'effort:high'])
		expect(mvp.native.intent).toBe('delegation')
		expect(mvp.reviewLaunchesUsed).toBe(0)
	})

	test('failed dispatch identifies the existing child rather than inviting a duplicate launch', async () => {
		const harness = await createHarness()
		harness.child.appendUserMessage = async () => { throw new Error('connection lost') }
		await expect(harness.role({ ...assignment, operation: 'launch', role: 'oracle' })).rejects.toThrow('Child T-role-child was created but dispatch failed or is unknown. Inspect it before retrying.')
		expect(harness.launches).toHaveLength(1)
	})
})

describe('personal evidence-led workflow', () => {
	test('makes the bundled workflow available and gives top-level tasks its policy', async () => {
		const { result, skills } = await startTurn(null)
		expect(skills).toHaveLength(2)
		expect(skills[0]).toContain('name: working-with-evidence')
		expect(skills[1]).toContain('name: using-amp-harness')
		expect(result.message.content).toContain('harness:working-with-evidence')
		expect(result.message.content).toContain('inherit the parent model')
		expect(result.message.content).toContain('no-delegation instructions')
	})

	test('does not tell a reviewer child to start another review loop', async () => {
		const { result } = await startTurn('T-review-parent')
		expect(result).toEqual({})
	})

	test('does not redirect Ship or Push turns into another review loop', async () => {
		for (const changesWorkflow of ['ship', 'push_branch']) {
			const { result } = await startTurn(null, changesWorkflow)
			expect(result).toEqual({})
		}
	})

	test.each([
		['mvp', 'Use MVP workflow for the current task. Defer independent review until I ask for it.'],
		['standard', 'Use Standard workflow for the current task.'],
		['rigorous', 'Use Rigorous workflow for the current task.'],
		['review-deferred', 'Review the deferred work now using the shared engineering workflow. Establish the actual artifact and review scope first.'],
	])('palette command %s sends the selected intent to the current thread', async (id, expectedRequest) => {
		const { commands } = await startTurn(null)
		const messages = []
		await commands.get(id)({
			thread: { appendUserMessage: async (message) => messages.push(message) },
		})
		expect(messages).toEqual([{ type: 'user-message', content: expectedRequest }])
	})

	test('asks for a thread instead of creating one when a command has no active task', async () => {
		const { commands } = await startTurn(null)
		const notifications = []
		await commands.get('mvp')({ ui: { notify: async (message) => notifications.push(message) } })
		expect(notifications).toEqual(['Open a thread and send a task before selecting its workflow.'])
	})
})

describe('opt-in completion loop', () => {
	test('does not continue ordinary requests, including quoted loop phrases', async () => {
		const harness = await createHarness()
		await harness.start({ message: 'Explain the phrase "keep going until done"; do not implement.' })
		expect(await harness.end()).toBeUndefined()
		expect(harness.confirmations).toEqual([])
	})

	test('recovers a premature recap, preserves the task and review usage, then stops on completion', async () => {
		const harness = await createHarness()
		await harness.start()
		const loop = await arm(harness)
		expect(harness.confirmations[0].message).toContain(loop.plan)
		const followUp = await harness.end()
		expect(followUp.action).toBe('continue')
		expect(followUp.userMessage).toContain(loop.plan)
		expect(followUp.userMessage).toContain('Review launches already used: 1')
		expect(followUp.maxContinuations).toBe(5)
		expect(await harness.end()).toBeUndefined()
		await harness.start({ id: 'turn-2', message: followUp.userMessage })
		const current = JSON.parse(await harness.call({ operation: 'status' }))
		expect(current.loop.continuations).toBe(1)
		await expect(harness.call({ operation: 'checkpoint', taskID: loop.taskID, turnID: 'turn-2', status: 'continue', detail: 'Run original repro', reviewLaunchesUsed: 0 })).rejects.toThrow('cannot decrease')
		await harness.call({ operation: 'checkpoint', taskID: loop.taskID, turnID: 'turn-2', status: 'complete', detail: 'Original cancellation scenario now passes on the final candidate; bounded review complete.', reviewLaunchesUsed: 2 })
		expect(await harness.end({ id: 'turn-2' })).toBeUndefined()
	})

	test.each(['waiting', 'blocked'])("does not auto-answer or retry a %s checkpoint", async (status) => {
		const harness = await createHarness()
		await harness.start()
		const loop = await arm(harness)
		await harness.call({ operation: 'checkpoint', taskID: loop.taskID, turnID: 'turn-1', status, detail: 'Need approval or unavailable target; no safe next action.', reviewLaunchesUsed: 1 })
		expect(await harness.end()).toBeUndefined()
		expect(JSON.parse(await harness.call({ operation: 'status' })).loop).toBeNull()
	})

	test.each(['cancelled', 'error'])('disarms on %s rather than reviving the task', async (status) => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		expect(await harness.end({ status })).toBeUndefined()
		expect(await harness.end()).toBeUndefined()
	})

	test('does not arm after a rejected confirmation or an aborted tool call', async () => {
		const harness = await createHarness()
		await harness.start()
		harness.context.ui.confirm = async () => false
		expect(await harness.call({ operation: 'start', turnID: 'turn-1', plan: 'Do work', reviewLaunchesUsed: 0 })).toBe('Completion loop not started.')
		expect(await harness.end()).toBeUndefined()
		harness.context.signal = AbortSignal.abort()
		await expect(arm(harness)).rejects.toThrow('cancelled turn')
	})

	test('stops after exactly five follow-ups and reports incomplete rather than success', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		for (let index = 0; index < 5; index++) {
			const followUp = await harness.end({ id: `turn-${index + 1}` })
			expect(followUp.action).toBe('continue')
			await harness.start({ id: `turn-${index + 2}`, message: followUp.userMessage })
		}
		expect(await harness.end({ id: 'turn-6' })).toBeUndefined()
		expect(harness.notifications.at(-1)).toContain('Task is incomplete, not passed')
		expect(JSON.parse(await harness.call({ operation: 'status' })).loop).toBeNull()
	})

	test('a new user request disarms the old goal and rejects stale checkpoints', async () => {
		const harness = await createHarness()
		await harness.start()
		const loop = await arm(harness)
		await harness.start({ id: 'turn-2', message: 'Stop that and just explain the design.' })
		expect(await harness.end({ id: 'turn-1' })).toBeUndefined()
		expect(await harness.end({ id: 'turn-2' })).toBeUndefined()
		await expect(harness.call({ operation: 'checkpoint', taskID: loop.taskID, turnID: 'turn-1', status: 'continue', detail: 'Old work', reviewLaunchesUsed: 1 })).rejects.toThrow('Stale')
	})

	test('cancels a queued stale follow-up after a new request or plugin reload', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		const followUp = await harness.end()
		await harness.start({ id: 'turn-2', message: 'New task instead' })
		const stale = await harness.start({ id: 'turn-3', message: followUp.userMessage })
		expect(stale).toEqual({})
		expect(harness.cancellations).toEqual(['T-test'])
		const reloaded = await createHarness()
		await reloaded.start({ id: 'turn-3', message: followUp.userMessage })
		expect(reloaded.cancellations).toEqual(['T-test'])
	})

	test('duplicate starts preserve activation and inject only the current running context', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		const followUp = await harness.end()
		const started = await harness.start({ id: 'turn-2', message: followUp.userMessage })
		const context = JSON.parse(started.message.content.split('Completion context: ')[1])
		expect(context.loop.continuation).toEqual({ phase: 'running' })
		await harness.start({ id: 'turn-2', message: followUp.userMessage })
		expect(harness.notifications).toEqual([])
		expect((await harness.end({ id: 'turn-2' })).action).toBe('continue')
	})

	test('a missed checkpoint is identified rather than presenting old progress as fresh', async () => {
		const harness = await createHarness()
		await harness.start()
		const loop = await arm(harness)
		await harness.call({ operation: 'checkpoint', taskID: loop.taskID, turnID: 'turn-1', status: 'continue', detail: 'Run the original repro', reviewLaunchesUsed: 1 })
		const first = await harness.end()
		await harness.start({ id: 'turn-2', message: first.userMessage })
		const second = await harness.end({ id: 'turn-2' })
		expect(second.userMessage).toContain('No checkpoint was recorded for the ending turn')
		expect(second.userMessage).toContain('Last checkpoint (turn turn-1): Run the original repro')
	})

	test('the stop command disarms without appending another agent request', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		await harness.commands.get('stop-loop')(harness.context)
		expect(await harness.end()).toBeUndefined()
	})

	test('a delayed confirmation cannot arm a newer turn', async () => {
		const harness = await createHarness()
		await harness.start()
		harness.context.ui.confirm = async () => {
			await harness.start({ id: 'turn-2', message: 'Cancel the previous request.' })
			return true
		}
		expect(await harness.call({ operation: 'start', turnID: 'turn-1', plan: 'Old goal', reviewLaunchesUsed: 0 })).toBe('Completion loop not started.')
		expect(await harness.end({ id: 'turn-2' })).toBeUndefined()
	})

	test('loops cannot start in reviewer children', async () => {
		const harness = await createHarness('T-parent')
		await harness.start()
		await expect(arm(harness)).rejects.toThrow('top-level')
		expect(await harness.end()).toBeUndefined()
	})

	test('Ship/Push transitions disarm an existing loop', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		await harness.start({ id: 'turn-2', changesWorkflow: 'ship' })
		expect(await harness.end({ id: 'turn-2' })).toBeUndefined()
		await expect(arm(harness, { turnID: 'turn-2' })).rejects.toThrow('Stale')
	})

	test('stopping while confirmation is open prevents delayed activation', async () => {
		const harness = await createHarness()
		await harness.start()
		harness.context.ui.confirm = async () => {
			await harness.commands.get('stop-loop')(harness.context)
			return true
		}
		expect(await harness.call({ operation: 'start', turnID: 'turn-1', plan: 'Do work', reviewLaunchesUsed: 0 })).toBe('Completion loop not started.')
		expect(await harness.end()).toBeUndefined()
	})

	test('an end handler cannot revive a loop stopped during its async parent lookup', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		harness.context.thread.parentThreadID = async () => {
			await harness.call({ operation: 'stop' })
			return null
		}
		expect(await harness.end()).toBeUndefined()
	})

	test('a checkpoint cannot restore an old task after a newer request arrives during lookup', async () => {
		const harness = await createHarness()
		await harness.start()
		const loop = await arm(harness)
		harness.context.thread.parentThreadID = async () => {
			harness.context.thread.parentThreadID = async () => null
			await harness.start({ id: 'turn-2', message: 'Different task' })
			return null
		}
		await expect(harness.call({ operation: 'checkpoint', taskID: loop.taskID, turnID: 'turn-1', status: 'continue', detail: 'Stale action', reviewLaunchesUsed: 1 })).rejects.toThrow('Stale')
		expect(await harness.end({ id: 'turn-2' })).toBeUndefined()
	})

	test('another thread and a reloaded plugin do not inherit activation', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness)
		harness.context.thread.id = 'T-other'
		await harness.start()
		expect(await harness.end()).toBeUndefined()
		harness.context.thread.id = 'T-test'
		expect((await harness.end()).action).toBe('continue')
		const reloaded = await createHarness()
		await reloaded.start()
		expect(await reloaded.end()).toBeUndefined()
	})

	test('MVP continuation retains review deferral', async () => {
		const harness = await createHarness()
		await harness.start()
		await arm(harness, { plan: 'MVP local edits with focused validation; independent review deferred. No pushes.', reviewLaunchesUsed: 0 })
		const followUp = await harness.end()
		expect(followUp.userMessage).toContain('independent review deferred')
		expect(followUp.userMessage).toContain('Review launches already used: 0')
	})
})
