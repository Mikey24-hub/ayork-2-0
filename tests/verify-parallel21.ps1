param([string]$Directory=(Get-Location).Path)
$ErrorActionPreference='Stop'
function Assert-ParallelValue($actual,$expected,$label) {
 if ($expected -is [double]) {
  if ($null -eq $actual -or [Math]::Abs([double]$actual-$expected)-gt 1e-8*[Math]::Max(1,[Math]::Abs($expected))) { throw "$label -> $actual vs $expected" }
 } elseif ($actual -ne $expected) { throw "$label -> $actual vs $expected" }
}
$test=Get-Content (Join-Path $Directory 'prueba21.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$excel=New-Object -ComObject Excel.Application
try {
 $excel.DisplayAlerts=$false
 $excel.AskToUpdateLinks=$false
 $excel.AutomationSecurity=3
 $book=$excel.Workbooks.Open((Join-Path $Directory 'paralelos21.xlsx'),0,$true)
 try {
  $excel.CalculateFullRebuild()
  $sheet=$book.Worksheets.Item('Alimentadores')
  Assert-ParallelValue $book.Worksheets.Item('Control').Range('B5').Value2 $test.issue 'Emisión'
  for ($i=0;$i -lt $test.rows.Count;$i++) {
   $r=$i+2
   $data=$test.rows[$i]
   Assert-ParallelValue $sheet.Range("A$r").Value2 $data.id "Tablero $r"
   Assert-ParallelValue $sheet.Range("E$r").Value2 ([double]$data.ib) "RMS de fase $r"
   Assert-ParallelValue $sheet.Range("H$r").Value2 ([double]$data.inN) "RMS N $r"
   Assert-ParallelValue $sheet.Range("U$r").Value2 ([double]$data.ix) "Iz total $r"
   Assert-ParallelValue $sheet.Range("Y$r").Value2 ([double]$data.drop) "Caída $r"
   Assert-ParallelValue $sheet.Range("AN$r").Value2 ([double]$data.sets) "Juegos $r"
   Assert-ParallelValue $sheet.Range("AE$r").Value2 'COINCIDE' "Cotejo $r"
   $label='F '+$data.sets+' × '+$sheet.Range("O$r").Value2+' / N '+$data.sets+' × '+$sheet.Range("P$r").Value2
   Assert-ParallelValue $label $data.label "Calibre $r"
   if ($null -ne $data.k) { Assert-ParallelValue $sheet.Range("AS$r").Value2 ([double]$data.k) "k IEC $r" }
  }
  $sheet.Range('AN2').Formula='1'
  $excel.CalculateFullRebuild()
  Assert-ParallelValue $sheet.Range('U2').Value2 ([double]($test.rows[0].ix/2)) 'Iz por un solo juego'
  Assert-ParallelValue $sheet.Range('Y2').Value2 ([double]($test.rows[0].drop*2)) 'Mayor caída con un juego'
  Assert-ParallelValue $sheet.Range('AE2').Value2 'DIFIERE' 'Identifica cambio de juego'
  $sheet.Range('AN2').Formula='2'
  $sheet.Range('AQ3').Formula='50'
  $excel.CalculateFullRebuild()
  Assert-ParallelValue $sheet.Range('H3').Value2 ([double]150) 'Neutro tras aumentar 3n'
  Assert-ParallelValue $sheet.Range('AS3').Value2 ([double]0.82) 'k del escalón siguiente'
  Assert-ParallelValue $sheet.Range('AE3').Value2 'DIFIERE' 'Identifica cambio de armónicos'
  $sheet.Range('AQ3').Formula='45'
  $excel.CalculateFullRebuild()
  Assert-ParallelValue $sheet.Range('AE2').Value2 'COINCIDE' 'Restauración paralelo'
  Assert-ParallelValue $sheet.Range('AE3').Value2 'COINCIDE' 'Restauración IEC'
  Write-Output "PASS Excel $($excel.Version) · 2 tableros · $($test.issue)"
 } finally { $book.Close($false) }
} finally {
 $excel.Quit()
 [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}

