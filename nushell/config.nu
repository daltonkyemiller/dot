$env.PATH = (
  [
    ($env.HOME | path join "bin")
    ($env.HOME | path join ".local/bin")
    ($env.HOME | path join ".local/share/bob/nvim-bin")
    ($env.HOME | path join "go/bin")
    ($env.HOME | path join ".npm-global/bin")
    ($env.HOME | path join "n/bin")
    ($env.HOME | path join ".bun/bin")
    ($env.HOME | path join ".cargo/bin")
    ($env.HOME | path join ".deno/bin")
    ($env.HOME | path join ".opencode/bin")
    ($env.HOME | path join ".fly/bin")
    ($env.HOME | path join ".local/share/pnpm/bin")
    "/usr/local/bin"
    "/opt/homebrew/bin"
    "/opt/homebrew/sbin"
  ]
  | append $env.PATH
  | uniq
)

$env.EDITOR = $env.EDITOR? | default "nvim"
$env.VISUAL = $env.VISUAL? | default $env.EDITOR

$env.config = {
  edit_mode: vi
  history: {
    file_format: sqlite
    max_size: 10_000
    sync_on_enter: true
  }
  show_banner: false
}

alias n = nvim
alias c = CLAUDE_CODE_NO_FLICKER=1 claude --allow-dangerously-skip-permissions
alias lzd = lazydocker
alias lzg = lazygit

def --wrapped ll [...arguments: string] {
  if (which eza | is-not-empty) {
    ^eza -la --group-directories-first --icons=auto ...$arguments
  } else {
    ^ls -lah ...$arguments
  }
}

def --wrapped l [...arguments: string] {
  if (which eza | is-not-empty) {
    ^eza -bGF --header --git --group-directories-first --icons=auto ...$arguments
  } else {
    ^ls ...$arguments
  }
}

def --wrapped la [...arguments: string] {
  if (which eza | is-not-empty) {
    ^eza --long --all --group --group-directories-first ...$arguments
  } else {
    ^ls -A ...$arguments
  }
}

def --wrapped lt [...arguments: string] {
  if (which eza | is-not-empty) {
    ^eza --tree --level=2 --icons=auto ...$arguments
  } else {
    ^ls ...$arguments
  }
}

if (which zoxide | is-not-empty) {
  $env.config.hooks.env_change.PWD = (
    $env.config.hooks.env_change.PWD?
    | default []
    | append {|_, directory| zoxide add -- $directory }
  )
}

def --env --wrapped __zoxide_cd [...arguments: string] {
  let destination = match $arguments {
    [] => "~"
    ["-"] => "-"
    [$path] if (($path | path expand | path type) == "dir") => $path
    _ => (zoxide query --exclude $env.PWD -- ...$arguments | str trim)
  }
  cd $destination
}

alias cd = __zoxide_cd

def --env --wrapped cdi [...arguments: string] {
  cd (zoxide query --interactive -- ...$arguments | str trim)
}
