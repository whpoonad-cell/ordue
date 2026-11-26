import { copyFileSync, existsSync, writeFileSync } from 'node:fs'

copyFileSync('dist/index.html', 'dist/404.html')
writeFileSync('dist/.nojekyll', '')

const robots = 'dist/robots.txt'
if (!existsSync(robots)) {
  writeFileSync(robots, 'User-agent: *\nAllow: /\n')
}
