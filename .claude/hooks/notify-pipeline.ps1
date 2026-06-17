$raw = [Console]::In.ReadToEnd()
try { $j = $raw | ConvertFrom-Json } catch { exit 0 }
$path = $j.tool_input.file_path
if (-not $path) { exit 0 }
$name = ($path -replace '\\', '/').Split('/')[-1]
if (($name -match '_OUT\.json$') -or ($name -eq 'product_facts.json') -or ($name -eq 'scoring_output.json') -or ($name -eq 'compiled_SQL_query.txt')) {
  [Console]::Error.WriteLine("[pipeline] wrote $name")
}
exit 0
