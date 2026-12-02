const fs = require("fs")
const path = require("path")

exports.default = async function afterPack(context) {
  const projectDir = context.packager.projectDir
  const srcNodeModules = path.join(projectDir, ".next", "standalone", "node_modules")
  const destNodeModules = path.join(
    context.appOutDir,
    "resources",
    "app",
    ".next",
    "standalone",
    "node_modules"
  )

  if (!fs.existsSync(srcNodeModules)) {
    throw new Error(`Missing standalone node_modules at ${srcNodeModules}`)
  }

  fs.mkdirSync(path.dirname(destNodeModules), { recursive: true })
  fs.cpSync(srcNodeModules, destNodeModules, {
    recursive: true,
    dereference: true,
    force: true,
  })
  console.log(`[afterPack] Copied standalone node_modules -> ${destNodeModules}`)
}
