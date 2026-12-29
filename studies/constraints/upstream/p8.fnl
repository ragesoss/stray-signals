(local {: vec2} (require :lib.utils.math))
(local {: srgb} (require :lib.utils.draw))
(import-macros {: class} :lib.utils.macros)
(local noise (require :lib.utils.noise))
(local constraints (require :art.constraints.constraints))

(fn color [branchidx segidx branch]
  (var alpha (- 1 (/ segidx (length branch.points))))
  (set alpha (- 1.0 (* 2 (math.abs (- alpha 0.5)))))
  (when (<= (length branch.points) 10) (set alpha 0))
  (local col (if (= (% branchidx 13) 0) (srgb 0.8 0.62 0.18)
                 (= (% branchidx 21) 0) (srgb 0.52 0.48 0.28)
                 (= (% branchidx 2) 0) (srgb 0.62 0.68 0.18)
                 (srgb 0.36 0.61 0.07)))
  (set col.w alpha)
  col)

(fn segment-length [_branchidx _branch] 0.02)

(fn line-width [branchidx _segid _branch]
  (if (= (% branchidx 11) 0) 6 1))

(fn angle [p _branch]
  (local a (if (= (% (math.floor p.x) 2) 0) (/ math.pi 3) (/ math.pi -3)))
  (+ a (noise.random -0.05 0.05)))

(constraints.make {: color
                   : segment-length
                   : angle
                   :background (srgb 0.32 0.28 0.18)
                   :origin (vec2 0 -0.24)
                   : line-width
                   :screenshot-iterations 206})
