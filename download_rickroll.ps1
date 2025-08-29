# PowerShell script to download Rick Astley's "Never Gonna Give You Up" video
# This will download the video to use locally in the website

# Define URL and output file
$url = "https://github.com/GarrettOHara/website-assets/raw/main/rickroll.mp4"
$outputFile = "rickroll.mp4"
$outputPath = Join-Path -Path (Get-Location) -ChildPath $outputFile

Write-Host "Downloading Rick Astley's 'Never Gonna Give You Up'..."
Write-Host "This may take a minute depending on your internet connection..."

# Download the file
try {
    Invoke-WebRequest -Uri $url -OutFile $outputPath
    Write-Host "Download complete! File saved as: $outputPath"
    Write-Host "Now updating the HTML file to use the local video..."
} catch {
    Write-Host "Error downloading the file: $_"
    exit 1
}
