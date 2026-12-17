# GitHub Pages 배포: dist를 gh-pages 브랜치로 밀어 넣는다. (npm run deploy)
$ErrorActionPreference = 'Stop'
$env:GH_PAGES = '1'
npx.cmd vite build
Copy-Item dist/index.html dist/404.html -Force
Push-Location dist
git init -q
git checkout -q -B gh-pages
git add -A
git -c user.name=lhb -c user.email=leehanbee35@gmail.com commit -q -m "deploy"
git push -f https://github.com/leehanbee35/duru.git gh-pages
Pop-Location
Remove-Item dist/.git -Recurse -Force
