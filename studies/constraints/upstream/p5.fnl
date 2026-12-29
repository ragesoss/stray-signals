(local {: srgb} (require :lib.utils.draw))
(local noise (require :lib.utils.noise))
(import-macros {: class} :lib.utils.macros)
(local constraints (require :art.constraints.constraints))

(fn color [_branchidx segidx branch]
  (var alpha (- 1 (/ segidx (length branch.points))))
  (set alpha (- 1.0 (* 2 (math.abs (- alpha 0.5)))))
  (when (<= (length branch.points) 10) (set alpha 0))
  (local col (srgb 0.95 0.44 0.59))
  (set col.w alpha)
  col)

(fn segment-length [_branchidx _branch] 0.009)

(fn angle [p _branch]
  (- (noise.simplex (* p 10)) 0.5))

(constraints.make {: color
                   : segment-length
                   : angle
                   :background (srgb 0.51 0.36 0.56)
                   :screenshot-iterations 236})
