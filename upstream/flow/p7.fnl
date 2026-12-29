(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))

(fn configure [t]
  (set t.window.msaa 16)
  (set t.window.width 3840)
  (set t.window.height 2160))

(local pallete {:background (rgb 0.11 0.11 0.08)
                :col1 (rgb 0.9 0.8 0.5)
                :col2 (rgb 0.5 0.8 0.3)})

(fn cell-vector [self col row]
  (local v (vec2 col row))
  (local c (* (self:grid-size) 0.5))
  (local ang (v:atan2 c))
  (+ ang (* 1.9 (noise.perlin (* (/ v (self:grid-size)) 5)))))

(fn point-position [_self index]
  (local dimens (dimensions))
  (local theta (* index 0.1))
  (local r (* index 2))
  (local v (Vector2.from-polar r theta))
  (+ v (/ dimens 2)))

(local vines-cfg (flow-config.make {:particles-count 2000
                                    :max-segments-count 800
                                    :screenshot-iterations 800
                                    :cell-size (vec2 20)
                                    :wrap-around false
                                    :point-velocity #(vec2 0)
                                    : point-position
                                    : cell-vector}))

(fn vines-drawer [traces]
  (love.graphics.setLineWidth 1)

  (fn on-each-trace [p1 p2 lineidx segmentidx segments]
    (when (<= (p1:distance-to p2) 20)
      (local fade (/ (- segmentidx 1) (length segments)))
      (local c (if (= (% lineidx 2) 0) pallete.col1 pallete.col2))
      (when (= segmentidx 1)
        (set c.w 1)
        (love.graphics.setColor (c:unpack))
        (love.graphics.circle :fill p1.x p1.y 4))
      (set c.w (* (- 1 fade) 0.5))
      (love.graphics.setColor (c:unpack))
      (love.graphics.line p1.x p1.y p2.x p2.y)))

  (love.graphics.setLineStyle :smooth)
  (flow-drawer.each-trace traces on-each-trace))

(fn load []
  (love.math.setRandomSeed 0)
  (love.graphics.setBackgroundColor (pallete.background:unpack)))

(local vines (make-flow vines-cfg vines-drawer {: load}))

(core.merge! vines {: configure})
