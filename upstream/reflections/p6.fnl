(local program (require :lib.program))
(local draw (require :lib.utils.draw))
(import-macros {: class} :lib.utils.macros)

(local colray (rgb 0.84 0.74 0.64))
(local colcircle (rgb 0.05 0.11 0.18))
(local colbg (rgb 0 0.09 0.13))

(local ray-count 2000)
(local radius 0.46)
(local reflections 6)
(local center (vec2 0.5))

(local M {})

(fn M.configure [t]
  (if (or (program.capturing?) false)
      (do
        (set t.window.msaa 8)
        (set t.window.width 3840)
        (set t.window.height 3840))
      (do
        (set t.window.width 640)
        (set t.window.height 640))))

(fn reflect-on-circle [ray point dir depth]
  (table.insert ray point)
  (when (> depth 0)
    (local vs (- point center))
    (local np (+ point (* dir -2 (vs:dot dir))))
    (local norm (: (- np center) :normalized))
    (local ndir (-> (dir:dot norm) (* 2) (#(* norm $)) (#(- dir $))))
    (reflect-on-circle ray np ndir (- depth 1))))

(local rays [])
(local ray-origin (+ center (Vector2.from-polar radius 0)))

(fn M.load []
  (love.graphics.setBackgroundColor (colbg:unpack))
  (noise.set-seed 0)
  (for [i 1 ray-count]
    (local f (/ (- i 0.5) ray-count))
    (local theta (+ (/ math.pi 2) (* f math.pi)))
    (local dir (Vector2.from-polar 1 theta))
    (local ray [])
    (reflect-on-circle ray ray-origin dir reflections)
    (table.insert rays ray)))

(fn draw-ray [points _bidx scale]
  (var lastp nil)
  (each [i p (ipairs (list.reverse points))]
    (local pos (* p scale))
    (when lastp
      (local col (colray:copy))
      (local o (/ (- i 1) (length points)))
      (set col.w (draw.ease-in-expo o))
      (love.graphics.setColor (col:unpack))
      (love.graphics.line lastp.x lastp.y pos.x pos.y))
    (set lastp pos)))

(fn M.draw []
  (love.graphics.setLineWidth 1)
  (local scale (dimensions))
  (love.graphics.setColor (colcircle:unpack))
  (local c (* center scale))
  (love.graphics.circle :fill c.x c.y (* (+ radius 0.02) scale.x))
  (each [ridx ray (ipairs rays)]
    (draw-ray ray ridx scale)))

M
