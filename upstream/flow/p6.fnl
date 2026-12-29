(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))

(fn configure [t]
  (set t.window.msaa 16)
  (set t.window.width 3840)
  (set t.window.height 2160))

(local pallete {:background (rgb 0.52 0.42 0.57) :col1 (rgb 0.42 0.71 0.72)})

(fn cell-vector [self col row]
  (local v (vec2 col row))
  (local c (* (self:grid-size) 0.5))
  (local ang (v:atan2 c))
  (local ang2 (v:atan2 (+ c (math.sin v.y))))
  (+ ang (* ang2 (noise.simplex (* v 8)))))

(local vines-cfg (flow-config.make {:particles-count 8000
                                    :max-segments-count 800
                                    :screenshot-iterations 800
                                    :cell-size (vec2 20)
                                    :wrap-around false
                                    :point-velocity #(vec2 0)
                                    : cell-vector}))

(fn vines-drawer [traces]
  (fn on-each-trace [p1 p2 lineidx segmentidx segments]
    (when (<= (p1:distance-to p2) 20)
      (local fade (/ (- segmentidx 1) (length segments)))
      (local midout (- 1.0 (* 2 (math.abs (- fade 0.5)))))
      (local c (if (= (% lineidx 2) 0) pallete.col1
                   (lerp pallete.background pallete.col1 0.3)))
      (set c.w midout)
      (love.graphics.setLineWidth 1)
      (love.graphics.setColor (c:unpack))
      (love.graphics.line p1.x p1.y p2.x p2.y)))

  (love.graphics.setLineStyle :smooth)
  (flow-drawer.each-trace traces on-each-trace))

(fn load []
  (love.math.setRandomSeed 0)
  (love.graphics.setBackgroundColor (pallete.background:unpack)))

(local vines (make-flow vines-cfg vines-drawer {: load}))

(core.merge! vines {: configure})
