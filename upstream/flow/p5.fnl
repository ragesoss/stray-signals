(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))

(fn configure [t]
  (set t.window.msaa 16)
  (set t.window.width 3840)
  (set t.window.height 2160))

(local pallete {:background (rgb 0.08 0.12 0.16)
                :col1 (rgb 0.8 0.68 0.31)
                :col2 (rgb 0.89 0.26 0.32)})

(fn cell-vector [self col row]
  (-> (vec2 col row) (+ (vec2 2100 0)) (/ (self:grid-size)) noise.simplex
      (* 2 math.pi)))

(local vines-cfg (flow-config.make {:particles-count 2000
                                    :max-segments-count 700
                                    :screenshot-iterations 700
                                    :record-skip-iterations 0
                                    :force #0.1
                                    :max-speed #2.0
                                    :cell-size (vec2 20)
                                    :wrap-around false
                                    :point-velocity #(vec2 0)
                                    : cell-vector}))

(fn vines-drawer [traces]
  (local thicc 6)

  (fn on-each-trace [p1 p2 lineidx segmentidx segments]
    (when (<= (p1:distance-to p2) 20)
      (local fade (/ (- segmentidx 1) (length segments)))
      (local midout (- 1.0 (* 2 (math.abs (- fade 0.5)))))
      (local c (if (= (% lineidx 2) 0) pallete.col2 pallete.col1))
      (set c.w (* midout 0.3))
      (love.graphics.setLineWidth 1)
      (love.graphics.setColor (c:unpack))
      (for [_ 1 6]
        (local pp1x (noise.random (- p1.x thicc) (+ p2.x thicc)))
        (local pp2x (noise.random (- p1.x thicc) (+ p2.x thicc)))
        (local pp1y (noise.random (- p1.y thicc) (+ p2.y thicc)))
        (local pp2y (noise.random (- p1.y thicc) (+ p2.y thicc)))
        (love.graphics.line pp1x pp1y pp2x pp2y))))

  (love.graphics.setLineStyle :smooth)
  (flow-drawer.each-trace traces on-each-trace))

(fn load []
  (love.math.setRandomSeed 0)
  (love.graphics.setBackgroundColor (pallete.background:unpack)))

(local vines (make-flow vines-cfg vines-drawer {: load}))

(core.merge! vines {: configure})
