(local {: srgb} (require :lib.utils.draw))
(import-macros {: class} :lib.utils.macros)
(local constraints (require :art.constraints.constraints))

(fn color [branchidx segidx branch]
  (var alpha (- 1 (/ segidx (length branch.points))))
  (set alpha (- 1.0 (* 2 (math.abs (- alpha 0.5)))))
  (when (<= (length branch.points) 10) (set alpha 0))
  (local col (if (= (% branchidx 2) 0) (srgb 0.76 0.5 0.56)
                 (srgb 0.51 0.51 0.76)))
  (set col.w alpha)
  col)

(fn segment-length [_branchidx _branch] 0.009)

(fn line-width [branchidx _segid _branch]
  (if (= (% branchidx 13) 0) 6 1))

(fn angle [_p _branch]
  (local rand (- (love.math.random 0 4) 2))
  (* rand 0.3))

(constraints.make {: color
                   : segment-length
                   : angle
                   :background (srgb 0.2)
                   : line-width
                   :screenshot-iterations 236})
