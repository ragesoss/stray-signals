(local {: srgb} (require :lib.utils.draw))
(local noise (require :lib.utils.noise))
(import-macros {: class} :lib.utils.macros)
(local constraints (require :art.constraints.constraints))

(fn color [_branchidx segidx branch]
  (var alpha (- 1 (/ segidx (length branch.points))))
  (set alpha (- 1.0 (* 2 (math.abs (- alpha 0.5)))))
  (when (<= (length branch.points) 10) (set alpha 0))
  (srgb 0.82 0.7 0.7 alpha))

(fn segment-length [_branchidx _branch] 0.009)

(fn angle [p _branch]
  (- (noise.perlin (* p 50)) 0.5))

(constraints.make {: color
                   : segment-length
                   : angle
                   :background (srgb 0.74 0.33 0.48)
                   :screenshot-iterations 256})
