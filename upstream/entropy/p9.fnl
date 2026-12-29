(local program (require :lib.program))
(local {: compute-shader} (require :lib.shader))
(local {: CirclePacker} (require :art.circles.packing))

(local M {})

(local fullres false)
(local enable_antialiasing (or (program.capturing?) fullres))

(fn M.configure [t]
  (when enable_antialiasing
    (set t.window.msaa 8))
  (if (or (program.capturing?) fullres)
      (do
        (set t.window.width 3840)
        (set t.window.height 2880))
      (do
        (set t.window.width 800)
        (set t.window.height 600))))

(local cs (compute-shader.make {:local-size (vec3 8 8 1)}))

(local packed? true)

(fn M.load []
  (cs:load)
  (noise.set-seed 10)
  (cs:load)
  (cs:define-output-texture)
  (cs:uniform :enable_antialiasing enable_antialiasing)
  (when packed?
    (local packer (CirclePacker.make {:min-radius 0.03
                                      :gap 0
                                      :increment 0.0001
                                      :max-iterations 2000}))
    (packer:setup)
    (faccumulate [done? false _ 1 10 &until done?]
      (packer:add-circles 5))
    (cs:uniform :circles (->> packer.circles
                              (list.map #[$.pos.x $.pos.y $.radius])
                              list.flatten
                              unpack))
    (print (length packer.circles))
    (cs:uniform :circles_count (length packer.circles)))
  (cs:define-output-texture)
  (cs:execute))

(fn M.draw []
  (love.graphics.draw (cs:get-output-texture) 0 0))

M
