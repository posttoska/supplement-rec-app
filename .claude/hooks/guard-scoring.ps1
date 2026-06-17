$raw = [Console]::In.ReadToEnd()
try { $j = $raw | ConvertFrom-Json } catch { exit 0 }
$path = $j.tool_input.file_path
if (-not $path) { exit 0 }
$norm = ($path -replace '\\', '/').ToLower()
if ($norm -match 'scoring/scoring\.py$') {
  [Console]::Error.WriteLine("BLOCKED by PreToolUse hook: scoring.py is the tuned scoring source of truth and must not be edited.")
  exit 2
}
exit 0
