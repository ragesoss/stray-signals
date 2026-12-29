(local {: vec4} (require :lib.utils.math))
(local {: srgb} (require :lib.utils.draw))
(import-macros {: class} :lib.utils.macros)
(local constraints (require :art.constraints.constraints))

(fn color [branchidx segidx branch]
  (var alpha (- 1 (/ segidx (length branch.points))))
  (set alpha (- 1.0 (* 2 (math.abs (- alpha 0.5)))))
  (when (<= (length branch.points) 10) (set alpha 0))
  (local col (if (= (% branchidx 2) 0)
                 (srgb 0.81 0.66 0.37)
                 (srgb 0.91 0.76 0.47)))
  (set col.w alpha)
  col)

(fn segment-length [_branchidx _branch] 0.02)

(fn line-width [branchidx _segid _branch]
  (if (= (% branchidx 11) 0) 6 1))

(fn angle [_p _branch]
  (local rand (- (love.math.random 0 4) 2))
  (* rand 0.5 math.pi))

(constraints.make {: color
                   : segment-length
                   : angle
                   :background (vec4 0.36 0.04 0.0)
                   : line-width
                   :screenshot-iterations 206})
