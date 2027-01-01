param([string]$Directory=(Get-Location).Path)
$ErrorActionPreference='Stop'
function Assert-Number($actual,[double]$expected,$label){
 if($null -eq $actual -or [Math]::Abs([double]$actual-$expected)-gt 1e-8*[Math]::Max(1,[Math]::Abs($expected))){throw "$label -> $actual vs $expected"}
}
$case=Get-Content (Join-Path $Directory 'prueba22.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$excel=New-Object -ComObject Excel.Application
try{
 $excel.DisplayAlerts=$false
 $excel.AskToUpdateLinks=$false
 $excel.AutomationSecurity=3
 $book=$excel.Workbooks.Open((Join-Path $Directory 'espectro22.xlsx'),0,$true)
 try{
  $excel.CalculateFullRebuild()
  $feed=$book.Worksheets.Item('Alimentadores')
  $order=$book.Worksheets.Item('Espectro N')
  $control=$book.Worksheets.Item('Control')
  if($control.Range('B5').Value2 -ne $case.issue -or $feed.Range('AE3').Value2 -ne 'COINCIDE'){throw 'Emisión o cotejo incorrecto'}
  Assert-Number $feed.Range('E3').Value2 $case.phase 'Fase RMS'
  Assert-Number $feed.Range('H3').Value2 $case.neutral 'Neutro RMS'
  Assert-Number $feed.Range('BF3').Value2 $case.third 'Tercer armónico de neutro'
  Assert-Number $feed.Range('AV3').Value2 $case.in1 'Fundamental de neutro'
  Assert-Number $feed.Range('Y3').Value2 $case.drop 'Caída a 60 Hz'
  $order.Range('F3').Formula='0'
  $excel.CalculateFullRebuild()
  Assert-Number $order.Range('K3').Value2 ([Math]::Sqrt(1396)) 'Tercero sin cancelación parcial'
  Assert-Number $feed.Range('H3').Value2 ([Math]::Sqrt(2022)) 'Neutro recalculado'
  if($feed.Range('AE3').Value2 -ne 'DIFIERE'){throw 'No se detectó la diferencia del espectro'}
  $order.Range('F3').Formula='180'
  $excel.CalculateFullRebuild()
  if($feed.Range('AE3').Value2 -ne 'COINCIDE'){throw 'No se restauró el cotejo'}
  Write-Output "PASS Excel $($excel.Version) · espectro por orden · $($case.issue)"
 }finally{$book.Close($false)}
}finally{
 $excel.Quit()
 [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}

