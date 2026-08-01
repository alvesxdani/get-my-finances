#!/usr/bin/env bash
set -e

echo "🚀 Iniciando compilação local do iOS (.ipa)..."

# Garantir diretórios de saída
mkdir -p ios/build/IPA

# 1. Arquivar o projeto Release
echo "📦 Gerando arquivo .xcarchive..."
xcodebuild -workspace ios/GetMyFinances.xcworkspace \
  -scheme GetMyFinances \
  -configuration Release \
  -sdk iphoneos \
  -archivePath ios/build/GetMyFinances.xcarchive \
  archive \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO

# 2. Exportar o IPA
echo "📲 Gerando arquivo .ipa..."
if xcodebuild -exportArchive \
  -archivePath ios/build/GetMyFinances.xcarchive \
  -exportOptionsPlist ios/ExportOptions.plist \
  -exportPath ios/build/IPA \
  ALLOW_PROVISIONING_UPDATES=YES 2>/dev/null; then
  echo "✅ IPA gerado com sucesso via exportArchive em: ios/build/IPA/GetMyFinances.ipa"
else
  echo "📦 Empacotando arquivo .ipa a partir do .xcarchive (Payload)..."
  rm -rf ios/build/Payload
  mkdir -p ios/build/Payload
  cp -R ios/build/GetMyFinances.xcarchive/Products/Applications/GetMyFinances.app ios/build/Payload/
  cd ios/build
  zip -q -r IPA/GetMyFinances.ipa Payload
  rm -rf Payload
  cd ../..
  echo "✅ IPA gerado com sucesso em: ios/build/IPA/GetMyFinances.ipa"
fi
