(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))

(fn configure [t]
  (set t.window.msaa 16)
  (set t.window.width 3840)
  (set t.window.height 2160))

(local pallete {:background (rgb 0.8 0.9 0.95)
                :sun1 (rgb 0.8 0.7 0.2)
                :sun2 (rgb 0.86 0.2 0.34)
                :water1 (rgb 0.2 0.7 0.8)
                :water2 (rgb 0.28 0.5 0.74)})

(fn sun-pos [grid-size]
  (vec2 (- grid-size.x 50) 20))

(local sun-radius 20)
(local sun-index 320)

(fn cell-vector [self col row]
  (local grid (self:grid-size))
  (local v (vec2 col row))
  (local sunp (- v (sun-pos grid)))
  (local sun (+ (sunp:atan) (/ math.pi 2)))
  (local n (-> v (/ grid) (+ (vec2 1 1)) (* 2) noise.perlin))
  (if (< (sunp:length) sun-radius) sun
      (> v.y (* grid.y 0.6)) (-> n (- 0.5) (* math.pi 0.5))
      (* n 2 math.pi)))

(fn point-position [self index]
  (local grid (self:grid-size))
  (local size (dimensions))
  (local sunp (* (sun-pos grid) self.cell-size))
  (local rsize (* self.cell-size (- sun-radius 8)))
  (if (< index (- sun-index 50)) (noise.random2 (- sunp rsize) (+ sunp rsize))
      (< index sun-index)
      (noise.random2 (- sunp rsize (vec2 200 0))
                     (+ sunp (vec2 (- rsize.x) rsize.y)))
      (noise.random2 (vec2 0 (* size.y 0.66)) size)))

(local vines-cfg (flow-config.make {:particles-count 1200
                                    :max-segments-count 3600
                                    :screenshot-iterations 3600
                                    :record-skip-iterations 0
                                    :cell-size (vec2 20)
                                    :wrap-around false
                                    :point-velocity #(vec2 0)
                                    : point-position
                                    : cell-vector}))

(fn vines-drawer [traces]
  (local thickness #28)
  (local gap #6)

  (fn on-each-trace [p1 p2 lineidx segmentidx segments]
    (local f (/ (- segmentidx 1) (length segments)))
    (local mid (-> f (- 0.5) math.abs (* 2) (#(- 1 $))))
    (local c (lerp pallete.water1 pallete.water2 mid))
    (love.graphics.setColor (c:unpack))
    (when (< lineidx sun-index)
      (local c (lerp pallete.sun1 pallete.sun2 mid))
      (love.graphics.setColor (c:unpack)))
    (love.graphics.line p1.x p1.y p2.x p2.y))

  (love.graphics.setLineStyle :smooth)
  (flow-drawer.each-non-colliding-trace traces
                                        {: thickness : gap :disable false}
                                        on-each-trace))

(fn load []
  (love.math.setRandomSeed 9)
  (love.graphics.setBackgroundColor (pallete.background:unpack)))

(local vines (make-flow vines-cfg vines-drawer {: load}))

(core.merge! vines {: configure})
