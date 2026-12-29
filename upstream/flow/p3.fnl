(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))

(fn configure [t]
  (set t.window.msaa 16)
  (set t.window.width 3840)
  (set t.window.height 2160))

(local pallete {:background (rgb 0.14 0.17 0.21)
                :col1 (rgb 0.54 0.78 0.88)
                :col2 (rgb 0.64 0.4 0.8)})

(fn cell-vector [self col row]
  (local v (vec2 col row))
  (local c1 (-> (vec2 0.2 0.8) (* (self:grid-size))))
  (local c2 (-> (vec2 0.8 0.2) (* (self:grid-size))))
  (local c3 (-> (vec2 0.7 0.8) (* (self:grid-size))))
  (local th
         (lerp (+ (v:atan2 c1) (/ math.pi 2)) (+ (v:atan2 c2) (/ math.pi 2))
               (smoothstep -70 0 (- (v:distance-to c1) (v:distance-to c2)))))
  (lerp th (+ (v:atan2 c2) (/ math.pi 2))
        (smoothstep -30 10 (- (v:distance-to (/ (+ c1 c2) 2))
                              (v:distance-to c3)))))

(local vines-cfg (flow-config.make {:particles-count 1200
                                    :max-segments-count 700
                                    :screenshot-iterations 700
                                    :record-skip-iterations 0
                                    :cell-size (vec2 20)
                                    :wrap-around false
                                    :point-velocity #(vec2 0)
                                    : cell-vector}))

(fn vines-drawer [traces]
  (love.graphics.setLineWidth 1)

  (fn on-each-trace [p1 p2 _lineidx segmentidx segments]
    (when (<= (p1:distance-to p2) 20)
      (local fade (/ (- segmentidx 1) (length segments)))
      (local midout (- 1.0 (* 2 (math.abs (- fade 0.5)))))
      (local alpha midout)
      (local c (lerp pallete.col2 pallete.col1 fade))
      (set c.w alpha)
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
