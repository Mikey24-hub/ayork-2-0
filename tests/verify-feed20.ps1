param([string]$Directory=(Get-Location).Path)
$ErrorActionPreference='Stop'
function Assert-Feed20($actual,$expected,$label) {
 if ($expected -is [double]) {
  if ($null -eq $actual -or [Math]::Abs([double]$actual-$expected)-gt 1e-8*[Math]::Max(1,[Math]::Abs($expected))) { throw "$label -> $actual vs $expected" }
 } elseif ($actual -ne $expected) { throw "$label -> $actual vs $expected" }
}
$expected=Get-Content (Join-Path $Directory 'prueba20.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$excel=New-Object -ComObject Excel.Application
try {
 $excel.DisplayAlerts=$false
 $excel.AskToUpdateLinks=$false
 $excel.AutomationSecurity=3
 $book=$excel.Workbooks.Open((Join-Path $Directory 'alimentadores20.xlsx'),0,$true)
 try {
  $excel.CalculateFullRebuild()
  $sheet=$book.Worksheets.Item('Alimentadores')
  Assert-Feed20 $book.Worksheets.Item('Control').Range('B5').Value2 $expected.issue 'Emisión'
  Assert-Feed20 $book.Worksheets.Item('Control').Range('B27').Value2 'COINCIDE' 'Demanda R19 del mismo expediente'
  for ($i=0;$i -lt $expected.rows.Count;$i++) {
   $r=$i+2
   $row=$expected.rows[$i]
   Assert-Feed20 $sheet.Range("A$r").Value2 $row.id "Tablero $r"
   Assert-Feed20 $sheet.Range("E$r").Value2 ([double]$row.phase) "Ib $r"
   Assert-Feed20 $sheet.Range("H$r").Value2 ([double]$row.neutral) "IN $r"
   Assert-Feed20 $sheet.Range("Y$r").Value2 ([double]$row.drop) "Caída $r"
   if (! $row.label.StartsWith('F '+$sheet.Range("O$r").Value2+' / N '+$sheet.Range("P$r").Value2)) { throw "Calibres discordantes en fila $r" }
   Assert-Feed20 $sheet.Range("AE$r").Value2 'COINCIDE' "Cotejo $r"
  }
  $save=$sheet.Range('O2').Value2
  $sheet.Range('O2').Value2='14 AWG'
  $excel.CalculateFullRebuild()
  Assert-Feed20 $sheet.Range('AE2').Value2 'DIFIERE' 'Identifica cambio de calibre'
  $sheet.Range('O2').Value2=$save
  $l=$sheet.Range('J2').Value2
  $sheet.Range('J2').Value2=[double]($l*2)
  $excel.CalculateFullRebuild()
  Assert-Feed20 $sheet.Range('Y2').Value2 ([double]($expected.rows[0].drop*2)) 'La caída se recalcula al cambiar la longitud'
  Assert-Feed20 $sheet.Range('AE2').Value2 'DIFIERE' 'Identifica cambio de longitud'
  $sheet.Range('J2').Formula=[string]$l
  $sheet.Range('G2').Value2=[double]1.73
  $excel.CalculateFullRebuild()
  Assert-Feed20 $sheet.Range('H2').Value2 ([double]($expected.rows[0].phase*1.73)) 'Control aritmético del 173 %'
  Assert-Feed20 $sheet.Range('AE2').Value2 'DIFIERE' 'Identifica cambio de neutro'
  $sheet.Range('G2').Value2=[double]0
  $excel.CalculateFullRebuild()
  Assert-Feed20 $sheet.Range('AE2').Value2 'COINCIDE' 'Restauración'
  Write-Output "PASS Excel $($excel.Version) · $($expected.rows.Count) tableros · $($expected.issue)"
 } finally { $book.Close($false) }
} finally {
 $excel.Quit()
 [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}

