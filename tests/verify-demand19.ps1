param([string]$Directory=(Get-Location).Path)
$ErrorActionPreference='Stop'
function Assert-Demand19($actual,$expected,$label) {
 if ($expected -is [double]) {
  if ($null -eq $actual -or [Math]::Abs([double]$actual-$expected)-gt 1e-8*[Math]::Max(1,[Math]::Abs($expected))) { throw "$label -> $actual vs $expected" }
 } elseif ($actual -ne $expected) { throw "$label -> $actual vs $expected" }
}
$expectation=Get-Content (Join-Path $Directory 'prueba-demanda19.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$excel=New-Object -ComObject Excel.Application
try {
 $excel.DisplayAlerts=$false
 $excel.AskToUpdateLinks=$false
 $excel.AutomationSecurity=3
 $book=$excel.Workbooks.Open((Join-Path $Directory 'demanda19.xlsx'),0,$true)
 try {
  $excel.CalculateFullRebuild()
  $sheet=$book.Worksheets.Item('Demanda')
  $control=$book.Worksheets.Item('Control')
  Assert-Demand19 $control.Range('B5').Value2 $expectation.issue 'Identificador'
  for ($i=0;$i -lt $expectation.scopes.Count;$i++) {
   $r=$i+2
   $scope=$expectation.scopes[$i]
   Assert-Demand19 $sheet.Range("A$r").Value2 $scope.id "Tablero fila $r"
   Assert-Demand19 $sheet.Range("Z$r").Value2 ([double]$scope.demand) "VA fila $r"
   Assert-Demand19 $sheet.Range("AB$r").Value2 'COINCIDE' "Cotejo fila $r"
  }
  Assert-Demand19 $control.Range('B26').Value2 ([double]$expectation.scopes[0].demand) 'Demanda general en Control'
  Assert-Demand19 $control.Range('B27').Value2 'COINCIDE' 'Cotejo general en Control'
  $old=$sheet.Range('E2').Value2
  $sheet.Range('E2').Value2=[double]($old+1000)
  $excel.CalculateFullRebuild()
  Assert-Demand19 $sheet.Range('Z2').Value2 ([double]($expectation.scopes[0].demand+350)) 'Recálculo del tramo 35 %'
  Assert-Demand19 $control.Range('B27').Value2 'DIFIERE' 'Detección de diferencia'
  $sheet.Range('E2').Value2=$old
  $excel.CalculateFullRebuild()
  Assert-Demand19 $control.Range('B27').Value2 'COINCIDE' 'Restauración'
  Write-Output "PASS Excel $($excel.Version) · $($expectation.scopes.Count) alcances · $($expectation.issue)"
 } finally { $book.Close($false) }
} finally {
 $excel.Quit()
 [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}
