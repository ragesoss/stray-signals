(local {: srgb} (require :lib.utils.draw))
(import-macros {: class} :lib.utils.macros)
(local constraints (require :art.constraints.constraints))

(fn color [_branchidx segidx branch]
  (var alpha (- 1 (/ segidx (length branch.points))))
  (set alpha (- 1.0 (* 2 (math.abs (- alpha 0.5)))))
  (when (<= (length branch.points) 10) (set alpha 0))
  (srgb 0.44 0.43 0.4 alpha))

(fn segment-length [_branchidx _branch] 0.009)

(fn angle [_p _branch] 0.06)

(constraints.make {: color
                   : segment-length
                   : angle
                   :background (srgb 0.94 0.93 0.82)
                   :screenshot-iterations 266})
