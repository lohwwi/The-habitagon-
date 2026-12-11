$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:8620/")
$listener.Start()
$root = "D:\Habitagon"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $raw = $ctx.Request.Url.AbsolutePath
    $path = [System.Uri]::UnescapeDataString($raw)   # decode %20 and & safely
    if ($path -eq "/") { $path = "/index.html" }
    $file = Join-Path $root ($path -replace "/", "\")
    if ((Test-Path $file -PathType Leaf) -and ($file -like "*.mp3")) {
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.ContentType = "audio/mpeg"
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } elseif (Test-Path $file -PathType Leaf) {
      $html = [System.IO.File]::ReadAllText($file)
      $bytes = [System.Text.Encoding]::UTF8.GetBytes($html)
      $ctx.Response.ContentType = "text/html; charset=utf-8"
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
    }
  } catch {
    try { $ctx.Response.StatusCode = 500 } catch {}
  }
  $ctx.Response.OutputStream.Close()
}
