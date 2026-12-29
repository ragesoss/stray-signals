(local {: srgb} (require :lib.utils.draw))
(local noise (require :lib.utils.noise))
(import-macros {: class} :lib.utils.macros)
(local constraints (require :art.constraints.constraints))

(fn color [branchidx segidx branch]
  (var alpha (- 1 (/ segidx (length branch.points))))
  (set alpha (- 1.0 (* 2 (math.abs (- alpha 0.5)))))
  (when (<= (length branch.points) 10) (set alpha 0))
  (local col (if (= (% branchidx 2) 0) (srgb 1 0.5 0.6) (srgb 1)))
  (set col.w alpha)
  col)

(fn segment-length [_branchidx _branch] 0.009)

(fn angle [_p _branch]
  (noise.random -0.5 0.5))

(constraints.make {: color
                   : segment-length
                   : angle
                   :background (srgb 0.22 0.33 0.45)
                   :screenshot-iterations 236})
