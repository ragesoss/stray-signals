(local recorder (require :lib.recorder))
(local program (require :lib.program))
(local {: flow-field} (require :art.flow.flow-field))

(fn make-flow [cfg drawer {: load : with-flow}]
  (local M {})
  (var points [])
  (var traces [])
  (var flow nil)

  (fn M.load []
    (love.math.setRandomSeed 0)
    (when load (load))
    (set points (cfg:generate-points))
    (set traces (list.make cfg.particles-count #[]))
    (set flow
         (flow-field.make {:grid-size (cfg:grid-size)
                           :force cfg.force
                           :max-speed cfg.max-speed
                           :wrap-around cfg.wrap-around
                           :dimensions (dimensions)
                           :initializer #(cfg:generate-vector-at-cell $...)}))
    (when with-flow (with-flow flow)))

  (fn next-state []
    (flow:apply points 1.0
                (fn [index point]
                  (local lines (. traces index))
                  (table.insert lines (point.position:copy))
                  (when (> (length lines) cfg.max-segments-count)
                    (table.remove lines 1)))))

  (var first-update? true)

  (fn M.update [_dt]
    (recorder.limit-fps)
    (when first-update?
      (set first-update? false)
      (core.repeat cfg.record-skip-iterations next-state))
    (if (program.screenshoting?)
        (core.repeat cfg.screenshot-iterations next-state)
        (core.repeat cfg.record-iterations-per-frame next-state)))

  (fn M.draw []
    (drawer traces))

  M)

{: make-flow}
