(local recorder (require :lib.recorder))
(local program (require :lib.program))
(local {: vec3} (require :lib.utils.math))
(local {: compute-shader} (require :lib.shader))

(local M {})

(local fullres false)
(local enable_antialiasing (or (program.capturing?) fullres))

(fn M.configure [t]
  (when enable_antialiasing
    (set t.window.msaa 8))
  (if (or (program.capturing?) fullres)
      (do
        (set t.window.width 3840)
        (set t.window.height 3840))
      (do
        (set t.window.width 800)
        (set t.window.height 800)))
  (recorder.configure {:duration-seconds 20}))

(local cs (compute-shader.make {:local-size (vec3 8 8 8)}))

(fn M.load []
  (cs:load)
  (cs:define-output-texture))

(fn M.update [_]
  (cs:uniform :enable_antialiasing enable_antialiasing)
  (cs:execute))

(fn M.draw []
  (love.graphics.draw (cs:get-output-texture) 0 0))

M
