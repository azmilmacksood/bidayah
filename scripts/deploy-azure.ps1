param(
    [Parameter(Mandatory = $true)]
    [string]$SubscriptionId,
    [string]$ResourceGroup = 'rg-qaida-alqari',
    [string]$AppName = 'qaida-alqari'
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    throw 'Install Azure CLI first: https://learn.microsoft.com/cli/azure/install-azure-cli'
}

$accountJson = az account show --output json 2>$null
if ($LASTEXITCODE -ne 0) {
    throw 'No Azure CLI session is connected. Run az login using the intended subscription account, then retry.'
}
$account = $accountJson | ConvertFrom-Json
if ($account.id -ne $SubscriptionId) {
    throw "Azure CLI is using subscription '$($account.name)' ($($account.id)). Select the intended subscription with az account set --subscription <id>, then retry. No resources were changed."
}

$appRoot = Split-Path $PSScriptRoot -Parent
$npm = 'npm'
$npx = 'npx'
if ($env:OS -eq 'Windows_NT') {
    $npm = 'npm.cmd'
    $npx = 'npx.cmd'
}
Push-Location $appRoot
try {
    & $npm test
    if ($LASTEXITCODE -ne 0) { throw 'Curriculum checks failed. Nothing was deployed.' }
    & $npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Production build failed. Nothing was deployed.' }
    & $npm run lint
    if ($LASTEXITCODE -ne 0) { throw 'Lint failed. Nothing was deployed.' }

    $groupExists = az group exists --name $ResourceGroup --output tsv
    if ($LASTEXITCODE -ne 0) { throw 'Could not check the Bidayah resource group. Verify subscription access before retrying.' }
    if ($groupExists -eq 'false') {
        az group create --name $ResourceGroup --location westeurope --tags application=qaida-al-qari --output none
        if ($LASTEXITCODE -ne 0) { throw 'Could not create the separate Bidayah resource group.' }
    } elseif ($groupExists -eq 'true') {
        $otherResources = az resource list --resource-group $ResourceGroup `
            --query "[?type!='Microsoft.Web/staticSites' || name!='$AppName'].id" --output tsv
        if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the existing Bidayah resource group.' }
        if (-not [string]::IsNullOrWhiteSpace(($otherResources -join "`n"))) {
            throw 'The Bidayah resource group contains unrelated resources. No resources were changed.'
        }
    } else {
        throw 'Azure returned an unexpected resource-group status. No resources were changed.'
    }

    $siteCount = az staticwebapp list --resource-group $ResourceGroup --query "[?name=='$AppName'] | length(@)" --output tsv
    if ($LASTEXITCODE -ne 0) { throw 'Could not check for the existing Bidayah Static Web App.' }
    if ($siteCount -eq '0') {
        az staticwebapp create --name $AppName --resource-group $ResourceGroup --location westeurope --sku Free --output none
        if ($LASTEXITCODE -ne 0) { throw "Could not create the Static Web App. The resource group '$ResourceGroup' may already have been created." }
    } elseif ($siteCount -eq '1') {
        $sku = az staticwebapp show --name $AppName --resource-group $ResourceGroup --query sku.name --output tsv
        if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the existing Bidayah Static Web App plan.' }
        if ($sku -ne 'Free') { throw 'The existing Bidayah app is not on the expected Free plan. No plan changes were made.' }
    } else {
        throw 'Azure returned an unexpected Static Web App count. No app was changed.'
    }

    $token = az staticwebapp secrets list --name $AppName --resource-group $ResourceGroup --query properties.apiKey --output tsv
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($token)) {
        throw 'Could not obtain the deployment token. The app resource exists, but content has not been published.'
    }
    $previousToken = [Environment]::GetEnvironmentVariable('SWA_CLI_DEPLOYMENT_TOKEN')
    try {
        $env:SWA_CLI_DEPLOYMENT_TOKEN = $token.Trim()
        & $npx --yes '@azure/static-web-apps-cli@2' deploy '.\dist' --env production
        if ($LASTEXITCODE -ne 0) { throw 'Content upload failed. Azure resources exist, but this deployment is not confirmed.' }
    } finally {
        [Environment]::SetEnvironmentVariable('SWA_CLI_DEPLOYMENT_TOKEN', $previousToken)
        $token = $null
    }
    $hostname = az staticwebapp show --name $AppName --resource-group $ResourceGroup --query defaultHostname --output tsv
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($hostname)) {
        throw 'Upload completed, but the public hostname could not be verified. Check the Azure portal before retrying.'
    }
    $url = "https://$($hostname.Trim())"
    $response = Invoke-WebRequest -UseBasicParsing -Uri $url
    if ($response.StatusCode -ne 200 -or $response.Content -notmatch 'data-app="qaida-al-qari"') {
        throw "The public site did not return the Bidayah app. Check $url before retrying."
    }
    Write-Output "Published Bidayah app: $url"
    Write-Output "Separate resource group: $ResourceGroup"
} finally {
    Pop-Location
}
