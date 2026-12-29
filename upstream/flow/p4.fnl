(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))

(fn configure [t]
  (set t.window.msaa 16)
  (set t.window.width 3840)
  (set t.window.height 2160))

(local pallete {:background (rgb 0.9 0.89 0.88)
                :col1 (rgb 0.87 0.16 0.17)
                :col2 (rgb 0.0 0.35 0.61)
                :col3 (rgb 0.16 0.09 0.12)
                :col4 (rgb 0.91 0.82 0.42)})

(fn cell-vector [self col row]
  (-> (vec2 col row) (/ (self:grid-size)) (* 0.5) noise.simplex (* 2 math.pi)))

(local vines-cfg (flow-config.make {:particles-count 1000
                                    :max-segments-count 500
                                    :screenshot-iterations 500
                                    :record-skip-iterations 0
                                    :cell-size (vec2 20)
                                    :wrap-around false
                                    :point-velocity #(vec2 0)
                                    : cell-vector}))

(fn vines-drawer [traces]
  (local thickness (fn [lineidx]
                     (if (= (% lineidx 4) 0) 28
                         (= (% lineidx 4) 1) 16
                         (= (% lineidx 4) 2) 8
                         20)))
  (local gap #10)

  (fn on-each-trace [p1 p2 lineidx _segmentidx _segments]
    (local c (if (= (% lineidx 4) 0) pallete.col1
                 (= (% lineidx 4) 1) pallete.col2
                 (= (% lineidx 4) 2) pallete.col3
                 pallete.col4))
    (love.graphics.setColor (c:unpack))
    (love.graphics.line p1.x p1.y p2.x p2.y))

  (love.graphics.setLineStyle :smooth)
  (flow-drawer.each-non-colliding-trace traces
                                        {: thickness : gap :disable false}
                                        on-each-trace))

(fn load []
  (love.math.setRandomSeed 0)
  (love.graphics.setBackgroundColor (pallete.background:unpack)))

(local vines (make-flow vines-cfg vines-drawer {: load}))

(core.merge! vines {: configure})
