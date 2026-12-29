(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))

(fn configure [t]
  (set t.window.msaa 16)
  (set t.window.width 3840)
  (set t.window.height 2160))

(local pallete {:background (rgb 0.19 0.16 0.24)
                :col1 (rgb 0.2 0.7 0.8)
                :col2 (rgb 0.28 0.5 0.74)
                :col3 (rgb 0.76 0.16 0.26)
                :col4 (rgb 0.88 0.7 0.24)})

(fn cell-vector [self col row]
  (local v (vec2 col row))
  (-> v (/ (self:grid-size)) (* 2) noise.simplex (* 2 math.pi)))

(local cfg (flow-config.make {:particles-count 300
                              :max-segments-count 800
                              :screenshot-iterations 800
                              :record-skip-iterations 0
                              :cell-size (vec2 20)
                              :wrap-around false
                              :point-velocity #(vec2 0)
                              : cell-vector}))

(fn drawer [traces]
  (love.graphics.setLineWidth 1)
  (local dimens (dimensions))
  (var last-pp [])
  (var last-idx nil)

  (fn on-each-trace [p1 p2 lineidx segmentidx segments]
    (local f (/ (- segmentidx 1) (length segments)))
    (local mid (-> f (- 0.5) math.abs (* 2) (#(- 1 $))))
    (local c (if (= (% lineidx 2) 0)
                 (lerp pallete.col1 pallete.col2 mid)
                 (lerp pallete.col3 pallete.col4 mid)))
    (local thic 0.13)
    (local count 50)
    (local theta (p1:atan2 p2))
    (local new-pp [])
    (for [i 1 count]
      (set c.w (* (- 1 (/ i count)) 0.6))
      (local del (Vector2.from-polar (* thic i i) theta))
      (local pp1 (+ p1 del))
      (table.insert new-pp pp1)
      (local pp2 (. last-pp i))
      (when (and pp2 (= lineidx last-idx) (pp1:inside-rect? (vec2 0) dimens))
        (love.graphics.setColor (c:unpack))
        (love.graphics.line pp1.x pp1.y pp2.x pp2.y)))
    (set last-idx lineidx)
    (set last-pp new-pp)
    (set c.w 1)
    (love.graphics.line p1.x p1.y p2.x p2.y))

  (love.graphics.setLineStyle :smooth)
  (flow-drawer.each-trace traces on-each-trace))

(fn load []
  (love.math.setRandomSeed 0)
  (love.graphics.setBackgroundColor (pallete.background:unpack)))

(local vines (make-flow cfg drawer {: load}))

(core.merge! vines {: configure})
