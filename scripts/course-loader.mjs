import { registerHooks } from "node:module"

registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL?.includes("/src/") && /^\.{1,2}\/[\w/-]+$/.test(spec))
      return next(spec + ".ts", ctx)
    return next(spec, ctx)
  },
})
