$ErrorActionPreference = 'Stop'
function Assert-AYORKValue($actual,$expected,$name) {
 if ($expected -is [double]) {
  if ($null -eq $actual -or [Math]::Abs([double]$actual-$expected) -gt [Math]::Max(1,[Math]::Abs($expected))*1e-8) { throw "$name -> [$actual], esperado [$expected]" }
 } elseif ($actual -ne $expected) { throw "$name -> [$actual], esperado [$expected]" }
}
function Assert-AYORKNoErrors($book) {
 $formulaCount=0
 foreach ($sheet in $book.Worksheets) {
  $range=$sheet.UsedRange
  $formulas=$range.Formula
  $values=$range.Value2
  for ($r=1;$r -le $values.GetLength(0);$r++) {
   for ($c=1;$c -le $values.GetLength(1);$c++) {
    if ($formulas[$r,$c] -is [string] -and $formulas[$r,$c].StartsWith('=')) {
     $formulaCount++
     if ($values[$r,$c] -is [int] -and $values[$r,$c] -lt -2146820000) {
      throw "$($sheet.Name)!$($r+$range.Row-1),$($c+$range.Column-1) -> $($values[$r,$c])"
     }
    }
   }
  }
 }
 $formulaCount
}
$excel=New-Object -ComObject Excel.Application
try {
 $excel.DisplayAlerts=$false
 $excel.AskToUpdateLinks=$false
 $excel.AutomationSecurity=3
 $snapshot=Get-Content (Join-Path $PSScriptRoot 'cotejo.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 $root=$PSScriptRoot
 $book=$excel.Workbooks.Open((Join-Path $root 'cotejo.xlsx'),0,$false)
 try {
  $control=$book.Worksheets.Item('Control')
  $circuits=$book.Worksheets.Item('Circuitos')
  $excel.CalculateFullRebuild()
  Assert-AYORKValue $control.Range('B5').Value2 $snapshot.issue 'emisión'
  Assert-AYORKValue $control.Range('B10').Value2 ([double]$snapshot.totals.P) 'W total'
  Assert-AYORKValue $control.Range('B11').Value2 ([double]$snapshot.totals.S) 'VA total'
  Assert-AYORKValue $control.Range('B13').Value2 'COINCIDE' 'cotejo global'
  for ($i=0;$i -lt $snapshot.rows.Count;$i++) {
   $r=$i+2
   $row=$snapshot.rows[$i]
   Assert-AYORKValue $circuits.Range("A$r").Value2 $row.id "circuito $r"
   Assert-AYORKValue $circuits.Range("C$r").Value2 $row.connection "conexión $r"
   Assert-AYORKValue $circuits.Range("L$r").Value2 ([double]$row.breaker) "In $r"
   foreach ($pair in @(@('X','pw'),@('Y','va'),@('Z','amp'),@('AC','drop'))) {
    Assert-AYORKValue $circuits.Range("$($pair[0])$r").Value2 ([double]$row.($pair[1])) "$($pair[0])$r"
   }
   Assert-AYORKValue $circuits.Range("AF$r").Value2 'COINCIDE' "control $r"
  }
  Write-Output "Cotejo Excel $($excel.Version), $($snapshot.rows.Count) circuitos, $(Assert-AYORKNoErrors $book) fórmulas"
  $book.Save()
  $original=$circuits.Range('E2').Value2
  $circuits.Range('E2').Value2=$original+100
  Assert-AYORKValue $control.Range('B13').Value2 'DIFIERE' 'cambio de carga'
  $circuits.Range('E2').Value2=$original
  $original=$control.Range('B6').Value2
  $control.Range('B6').Value2=3.001
  Assert-AYORKValue $circuits.Range('AE2').Value2 'REVISAR' 'acometida supera 3 %'
  $control.Range('B6').Value2=$original
  $original=$control.Range('B7').Value2
  $control.Range('B7').Value2=5.001
  Assert-AYORKValue $circuits.Range('AE2').Value2 'REVISAR' 'alimentador más ramal supera 5 %'
  $control.Range('B7').Value2=$original
  $original=$circuits.Range('F2').Value2
  $circuits.Range('F2').Value2=0
  Assert-AYORKValue $circuits.Range('Z2').Value2 '' 'fp nulo excluido'
  Assert-AYORKValue $control.Range('B13').Value2 'DIFIERE' 'fp nulo detectado'
  $circuits.Range('F2').Value2=$original
  Assert-AYORKValue $control.Range('B13').Value2 'COINCIDE' 'restauración de entrada'
 } finally { $book.Close($false) }

 foreach ($name in @('AYORK-Ejemplo.xlsx','AYORK-Plantilla.xlsx')) {
  $book=$excel.Workbooks.Open((Join-Path $root "recalculated/$name"),0,$false)
  try {
   $excel.CalculateFullRebuild()
   Write-Output "$name · $(Assert-AYORKNoErrors $book) fórmulas sin errores visibles"
   $book.Save()
   $inputs=$book.Worksheets.Item('Inicio')
   $loads=$book.Worksheets.Item('Cargas')
   $boards=$book.Worksheets.Item('Tableros')
   Assert-AYORKValue $inputs.Range('B33').Value2 'PENDIENTE' 'acometida sin soporte'
   $inputs.Range('B31').Value2=[double]3
   $inputs.Range('B32').Value2='Caso de prueba'
   Assert-AYORKValue $inputs.Range('B33').Value2 'REVISIÓN PARCIAL' '3 % inclusivo'
   $inputs.Range('B31').Value2=3.001
   Assert-AYORKValue $inputs.Range('B33').Value2 'SUPERA 3%' 'sobre 3 %'
   if ($name -eq 'AYORK-Ejemplo.xlsx') {
    $loads.Range('D6').Value2='Estufa eléctrica'
    $loads.Range('E6').Value2=[double]1
    $loads.Range('F6').Value2=[double]11000
    $loads.Range('G6').Value2=[double]1
    Assert-AYORKValue $boards.Range('K5').Value2 ([double]8000) '220.55 · estufa única'
    $loads.Range('E6').Value2=[double]2
    Assert-AYORKValue $boards.Range('P5').Value2 '' '220.55 · varias unidades sin subtotal ficticio'
    Assert-AYORKValue $boards.Range('X5').Value2 'REVISAR 220.55 · cálculo externo' '220.55 · aviso'
    $loads.Range('D6').Value2='Secadora'
    $loads.Range('E6').Value2=[double]1
    $loads.Range('F6').Value2=[double]3800
    Assert-AYORKValue $boards.Range('L5').Value2 ([double]5000) '220.54 · mínimo seco'
    $loads.Range('F6').Value2=[double]5400
    Assert-AYORKValue $boards.Range('L5').Value2 ([double]5400) '220.54 · placa superior'
    $loads.Range('E6').Value2=[double]2
    Assert-AYORKValue $boards.Range('P5').Value2 '' '220.54 · varias unidades sin subtotal ficticio'
    Assert-AYORKValue $boards.Range('X5').Value2 'REVISAR 220.54 · cálculo externo' '220.54 · aviso'
   }
   Write-Output "PASS escenarios $name"
  } finally { $book.Close($false) }
 }
} finally {
 $excel.Quit()
 [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}

