import { inferWSLDistroFromWindowsPath } from '@/core/process/execution-target/ExecutionTargetResolver';
import type { ExecutionTarget, TargetLaunchSpec } from '@/core/process/execution-target/types';
import { forwardWSLEnvironment, type WSLForwardedVariable } from '@/core/process/execution-target/WSLEnvironment';
import { getWSLExecutable } from '@/core/process/execution-target/WSLExecutable';
import { createExecutionPathMapper } from '@/core/process/execution-target/WSLPathMapper';

export interface BuildTargetLaunchSpecOptions {
  target: ExecutionTarget;
  command: string;
  args: readonly string[];
  hostCwd: string;
  env: Record<string, string>;
  forwardEnvironment?: readonly WSLForwardedVariable[];
}

// Capture startup exports in a separate process so rc files cannot consume or
// write protocol streams. Only validated variable names enter eval; values stay data.
const WSL_OUTER_SCRIPT = `# The outer shell retains protocol stdio and positional arguments.
if [ "\${DSH_WSL_HOME+x}" = x ]; then
  export HOME=$DSH_WSL_HOME
  unset DSH_WSL_HOME
fi
dsh_cwd=$PWD
dsh_count=0
dsh_umask=$(umask)
dsh_entries=\${WSLENV:-}
while [ -n "$dsh_entries" ]; do
  dsh_entry=\${dsh_entries%%:*}
  case "$dsh_entries" in *:*) dsh_entries=\${dsh_entries#*:};; *) dsh_entries=;; esac
  case "$dsh_entry" in */*w*) continue;; esac
  dsh_key=\${dsh_entry%%/*}
  case "$dsh_key" in ''|[0-9]*|*[!a-zA-Z0-9_]*) continue;; esac
  eval 'dsh_present=\${'"$dsh_key"'+x}'
  [ "$dsh_present" = x ] || continue
  eval 'dsh_value_'"$dsh_count"'=\${'"$dsh_key"'}'
  eval 'dsh_key_'"$dsh_count"'=$dsh_key'
  dsh_count=$((dsh_count + 1))
done
if [ -n "\${SHELL:-}" ]; then
  umask 077
  DSH_WSL_ENV_FILE=$(/usr/bin/mktemp /tmp/dsh-env-XXXXXX 2>/dev/null)
  export DSH_WSL_ENV_FILE
  dsh_capture_pid=
  dsh_watchdog_pid=
  dsh_setsid=$(command -v setsid)
  dsh_start_capture() {
    if [ -n "$dsh_setsid" ]; then exec "$dsh_setsid" "$@"; fi
    exec "$@"
  }
  dsh_stop_capture() {
    [ -n "$dsh_capture_pid" ] || return 0
    if [ -n "$dsh_setsid" ]; then
      kill -TERM "-$dsh_capture_pid" 2>/dev/null
      if kill -0 "-$dsh_capture_pid" 2>/dev/null; then
        /bin/sleep 0.1
        kill -KILL "-$dsh_capture_pid" 2>/dev/null
      fi
    else
      # Interactive startup shells may ignore TERM.
      kill -KILL "$dsh_capture_pid" 2>/dev/null
    fi
  }
  dsh_stop_watchdog() {
    if [ -n "$dsh_watchdog_pid" ]; then
      kill -TERM "$dsh_watchdog_pid" 2>/dev/null
      wait "$dsh_watchdog_pid" 2>/dev/null
      dsh_watchdog_pid=
    fi
  }
  dsh_cleanup() {
    dsh_stop_watchdog
    dsh_stop_capture
    if [ -n "$dsh_capture_pid" ]; then
      wait "$dsh_capture_pid" 2>/dev/null
      dsh_capture_pid=
    fi
    /bin/rm -f "$DSH_WSL_ENV_FILE"
  }
  trap dsh_cleanup 0
  trap 'exit 129' 1
  trap 'exit 130' 2
  trap 'exit 143' 15
  trap dsh_stop_capture USR1
  dsh_capture="exec /bin/sh -c 'export -p > \\"\\$DSH_WSL_ENV_FILE\\"'"
  dsh_captured=
  if [ -n "$DSH_WSL_ENV_FILE" ]; then
    case "\${SHELL##*/}" in
      csh|tcsh) dsh_start_capture "$SHELL" -c "$dsh_capture" </dev/null >/dev/null 2>&1 &;;
      *) dsh_start_capture "$SHELL" -l -i -c "$dsh_capture" </dev/null >/dev/null 2>&1 &;;
    esac
    dsh_capture_pid=$!
    (
      dsh_timer_pid=
      trap '[ -z "$dsh_timer_pid" ] || { kill -KILL "$dsh_timer_pid" 2>/dev/null; wait "$dsh_timer_pid" 2>/dev/null; }' 0
      trap 'exit' 1 2 15
      /bin/sleep 10 &
      dsh_timer_pid=$!
      wait "$dsh_timer_pid"
      dsh_timer_pid=
      # Interrupt the owner's wait so a deadline always takes the fallback.
      kill -USR1 "$$"
    ) </dev/null >/dev/null 2>&1 &
    dsh_watchdog_pid=$!
    wait "$dsh_capture_pid" 2>/dev/null && dsh_captured=yes
    dsh_stop_watchdog
    # Stop remaining group members even if the capture shell has already exited.
    if [ -n "$dsh_setsid" ]; then dsh_stop_capture; fi
    wait "$dsh_capture_pid" 2>/dev/null
    dsh_capture_pid=
  fi
  if [ "$dsh_captured" = yes ] && [ -s "$DSH_WSL_ENV_FILE" ] &&
      (. "$DSH_WSL_ENV_FILE") >/dev/null 2>&1; then
    . "$DSH_WSL_ENV_FILE"
  else
    printf '%s\\n' 'Unable to capture WSL shell environment; using the base environment.' >&2
  fi
  dsh_cleanup
  trap - 0 1 2 15 USR1
  unset -f dsh_cleanup dsh_start_capture dsh_stop_capture dsh_stop_watchdog
fi
dsh_i=0
while [ "$dsh_i" -lt "$dsh_count" ]; do
  eval 'dsh_key=\${dsh_key_'"$dsh_i"'}'
  eval 'dsh_value=\${dsh_value_'"$dsh_i"'}'
  export "$dsh_key=$dsh_value"
  unset "dsh_key_$dsh_i" "dsh_value_$dsh_i"
  dsh_i=$((dsh_i + 1))
done
cd "$dsh_cwd" || exit 1
dsh_command=$1
shift
case "$dsh_command" in '~/'*) dsh_command=$HOME/\${dsh_command#??};; esac
umask "$dsh_umask"
unset DSH_WSL_ENV_FILE dsh_setsid dsh_capture_pid dsh_watchdog_pid dsh_cwd dsh_count dsh_entries dsh_entry dsh_key dsh_present dsh_umask dsh_capture dsh_captured dsh_i dsh_value
exec "$dsh_command" "$@"
`;

function quoteWindowsArgument(value: string): string {
  if (value && !/[\s"]/u.test(value)) return value;
  return `"${value.replace(/(\\*)"/gu, '$1$1\\"').replace(/(\\+)$/u, '$1$1')}"`;
}

export function buildTargetLaunchSpec(options: BuildTargetLaunchSpecOptions): TargetLaunchSpec {
  const { target } = options;
  const pathMapper = createExecutionPathMapper(target);
  const spawnCwd = options.hostCwd;

  const workspaceDistro = inferWSLDistroFromWindowsPath(options.hostCwd);
  if (
    target.method === 'wsl'
    && target.distroName
    && workspaceDistro
    && target.distroName.toLowerCase() !== workspaceDistro.toLowerCase()
  ) {
    throw new Error(
      `WSL distro override "${target.distroName}" does not match workspace distro "${workspaceDistro}"`,
    );
  }

  if (target.method === 'wsl' && !target.distroName) {
    throw new Error(
      'Unable to determine the WSL distro. Set WSL distro override or configure a default WSL distro.',
    );
  }

  const targetCwd = pathMapper.toTargetPath(spawnCwd);

  if (!targetCwd) {
    throw new Error('WSL mode only supports Windows drive paths and \\\\wsl$ or \\\\wsl.localhost workspace paths');
  }

  return {
    target,
    command: target.method === 'wsl' ? getWSLExecutable() : options.command,
    // WSL --exec uses CommandLineToArgvW on the remaining command line.
    // Windows limits the entire command line to 32,767 characters; large prompts
    // must use a provider-owned file or stdin transport rather than argv.
    // A fixed argv[0] avoids its special executable-name parsing; all caller
    // command/argument values reach the constant POSIX script as positional data.
    args: target.method === 'wsl'
      ? ['--distribution', target.distroName!, '--cd', targetCwd, '--exec',
          '/bin/sh', '-c', WSL_OUTER_SCRIPT, 'dsh', options.command, ...options.args].map(quoteWindowsArgument)
      : [...options.args],
    ...(target.method === 'wsl' ? { windowsVerbatimArguments: true } : {}),
    spawnCwd,
    targetCwd,
    env: target.method === 'wsl'
      ? forwardWSLEnvironment(options.env, options.forwardEnvironment ?? [])
      : options.env,
    pathMapper,
  };
}
