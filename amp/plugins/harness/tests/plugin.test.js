import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import plugin from '../index.ts'

async function startTurn(parentThreadID, changesWorkflow) {
	const handlers = new Map()
	const skills = []
	const commands = new Map()
	await plugin({
		async registerSkill({ path }) {
			const content = await readFile(new URL(`../${path}/SKILL.md`, import.meta.url), 'utf8')
			skills.push(content)
		},
		registerCommand(id, options, handler) {
			commands.set(id, handler)
		},
		on(event, handler) {
			handlers.set(event, handler)
		},
	})
	const handler = handlers.get('agent.start')
	if (!handler) throw new Error('No agent.start handler registered')
	const result = await handler(
		{ message: 'Implement a behavior change', changesWorkflow },
		{ thread: { parentThreadID: async () => parentThreadID } },
	)
	return { result, skills, commands }
}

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
