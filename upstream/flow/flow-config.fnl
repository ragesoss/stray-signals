(local {: point} (require :art.flow.flow-field))
(import-macros {: class} :lib.utils.macros)

(class flow-config
       #{:particles-count 1000
         :max-segments-count 600
         :screenshot-iterations 400
         :record-skip-iterations 60
         :record-iterations-per-frame 1
         :force nil
         :max-speed nil
         :wrap-around true
         :cell-size (vec2 20 20)
         :point-position (fn [_]
                           (-> (dimensions)
                               (: :map-both #(love.math.random 0 $))))
         :point-velocity (fn [_]
                           (vec2 (noise.random) (noise.random)))
         :cell-vector (fn [self col row]
                        (local n (/ (vec2 col row) (self:grid-size)))
                        (* (noise.simplex (* n 2)) 2 math.pi))})

(fn flow-config.grid-size [self]
  (-> (dimensions) (/ self.cell-size) (: :floor)))

(fn flow-config.generate-vector-at-cell [self col row]
  (self.cell-vector self col row))

(fn flow-config.generate-points [self]
  (list.make self.particles-count
             (fn [i]
               (local position (self.point-position self i))
               (local velocity (self.point-velocity self i))
               (point.make {: position : velocity}))))

(local flow-drawer {})

(fn flow-drawer.each-trace [traces cb]
  (each [lineidx segments (ipairs traces)]
    (var skip? false)
    (each [segmentidx pos (ipairs segments) &until skip?]
      (local nextidx (+ (% (+ segmentidx 1) (length segments)) 1))
      (local nextpos (. segments nextidx))
      (when (<= (pos:distance-to nextpos) 10)
        (when (= (cb pos nextpos lineidx segmentidx segments) :break)
          (set skip? true))))))

(fn flow-drawer.each-non-colliding-trace [traces
                                          {: thickness : gap : disable}
                                          cb]
  (local drawn {})

  (fn evenly-spaced? [lineidx p]
    (var enuf-spes? true)
    (each [li points (pairs drawn) &until (not enuf-spes?)]
      (when (not= li lineidx)
        (each [_ drawnp (ipairs points) &until (not enuf-spes?)]
          (when (< (p:distance-to drawnp) (+ (thickness lineidx) (gap lineidx)))
            (set enuf-spes? false)))))
    enuf-spes?)

  (fn on-each [p1 p2 lineidx segmentidx segments]
    (set (. drawn lineidx) (or (. drawn lineidx) []))
    (if (and (not disable) (not (evenly-spaced? lineidx p1)))
        :break
        (do
          (table.insert (. drawn lineidx) p1)
          (love.graphics.setLineWidth (thickness lineidx))
          (cb p1 p2 lineidx segmentidx segments))))

  (flow-drawer.each-trace traces on-each))

(fn flow-drawer.default-drawer [traces
                                {: color1 : color2 : fade-easing : opacity}]
  (fn on-each-trace [p1 p2 lineidx segmentidx segments]
    ;; (set c.w alpha)
    (local fade (/ (- segmentidx 1) (length segments)))
    (local midout (- 1.0 (* 2 (math.abs (- fade 0.5)))))
    (local alpha (* (or opacity 1.0) midout))
    (local c (lerp (color1 p1 lineidx segmentidx segments)
                   (color2 p1 lineidx segmentidx segments)
                   ((or fade-easing #$) fade)))
    (set c.w alpha)
    (love.graphics.setColor (c:unpack))
    ;; (when (< segmentidx 30) (love.graphics.setColor 0 1 0))
    (love.graphics.line p1.x p1.y p2.x p2.y))

  (love.graphics.setLineWidth 0.001)
  (love.graphics.setLineStyle :smooth)
  (flow-drawer.each-trace traces on-each-trace))

;; (love.graphics.setColor 1 1 1)
;; (each [y row (ipairs flow.vectors)]
;;   (each [x th (ipairs row)]
;;     (local p (* (vec2 x y) vines-cfg.cell-size))
;;     (local p2 (+ (Vector2.from-polar 4 th) p))
;;     (love.graphics.circle :fill p.x p.y 2)
;;     (love.graphics.line p.x p.y p2.x p2.y)))

{: flow-config : flow-drawer}
