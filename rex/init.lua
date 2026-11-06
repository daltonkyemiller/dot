require("copy_mode")
rex.bind("ctrl+a>[", "copy_mode") -- or any key you like

rex.bind("ctrl+a>c", "client.tab.new")
rex.bind("ctrl+a>ctrl+c", "session.new")
rex.bind("ctrl+a>,", "session.rename")

rex.bind("ctrl+a>v", "pane.split", { direction = "right" })
rex.bind("ctrl+a>s", "pane.split", { direction = "down" })
rex.bind("ctrl+a>x", "pane.close")

rex.bind("cmd+h", "pane.focus", { direction = "left" })
rex.bind("cmd+j", "pane.focus", { direction = "down" })
rex.bind("cmd+k", "pane.focus", { direction = "up" })
rex.bind("cmd+l", "pane.focus", { direction = "right" })

rex.bind("cmd+shift+h", "pane.move", { direction = "left" })
rex.bind("cmd+shift+j", "pane.move", { direction = "down" })
rex.bind("cmd+shift+k", "pane.move", { direction = "up" })
rex.bind("cmd+shift+l", "pane.move", { direction = "right" })

local config_directory = os.getenv("XDG_CONFIG_HOME") or (os.getenv("HOME") .. "/.config")
local config_file = os.getenv("REX_CONFIG") or (config_directory .. "/rex/init.lua")
local fork_helper = (config_file:match("^(.*)/") or ".") .. "/fork-agent.py"

rex.action({
	name = "fork_agent",
	title = "Fork Agent Conversation",
	description = "Fork the focused Pi, omp, Codex, or Claude conversation into a new pane.",
	args = { direction = "string" },
	run = function(ctx, args)
		if args.direction ~= "horizontal" and args.direction ~= "vertical" then
			error("Fork direction must be horizontal or vertical.")
		end

		local process, process_error = rex.block.call("com.superlogical.terminal", "process", {
			block_id = ctx.block_id,
		})
		if not process then
			error(process_error)
		end
		process.rex_block = ctx.block_id
		process.rex_session = ctx.session_id

		local result, exec_error = rex.exec({ "python3", fork_helper }, {
			stdin = assert(rex.json.encode(process)),
			timeout = 15,
		})
		if not result then
			error(exec_error)
		end
		if not result.ok then
			error(result.stderr ~= "" and result.stderr or "Agent session discovery failed.")
		end

		local fork = assert(rex.json.decode(result.stdout))
		local split, split_error = rex.session.new_split({
			session_id = ctx.session_id,
			anchor_block_id = ctx.block_id,
			direction = args.direction,
			side = "after",
			ratio = 0.5,
			focus = true,
			layout = rex.layout.block({
				flavor = "com.superlogical.terminal.shell",
				options = {
					initial_input = fork.initial_input,
					cwd = fork.cwd,
					exit = { on_completion = false },
				},
			}),
		})
		if not split then
			error(split_error)
		end
		return split
	end,
})

rex.bind("ctrl+a>shift+v", "fork_agent", { direction = "horizontal" })
rex.bind("ctrl+a>shift+s", "fork_agent", { direction = "vertical" })

-- rexurrect: restore saved sessions when the server starts
do
	local home = os.getenv("HOME")
	local r = rex.exec({ home .. "/.cargo/bin/rexurrect", "auto-restore" }, {
		env = { REXURRECT_STATE_DIR = home .. "/.local/state/rexurrect" },
	})
	if r then
		io.stderr:write(r.stderr)
	end
end
