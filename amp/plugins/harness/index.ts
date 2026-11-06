import type { PluginAPI } from '@ampcode/plugin'

export const description =
	'Adds personal evidence-led workflows, MVP/Standard/Rigorous commands, and native Amp review routing from shared dotfiles policy.'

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
	await amp.registerSkill({ path: 'skills/working-with-evidence' })
	await amp.registerSkill({ path: 'skills/using-amp-harness' })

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
		if (event.changesWorkflow) return {}
		if (await context.thread.parentThreadID()) return {}

		return {
			message: {
				content: [
					'For nontrivial engineering, load harness:working-with-evidence for the shared workflow/evidence/design policies, and harness:using-amp-harness for native Amp routing.',
					'Respect current task intent and bounded review budgets. MVP/review-later defers independent review, not focused validation. No automatic review-until-clean.',
					'Normal Task subagents inherit the parent model; use the native child-thread route for another model or a Claude subscription reviewer. User scope, no-delegation instructions, safety, and billing preferences win.',
					'Prove the agreed outcome on the exact candidate and actual target. Missing, failing, stale, or wrong-target evidence is a gap, never a pass. Questions, prose, and fully specified trivial edits need no independent review.',
				].join('\n'),
			},
		}
	})
}
