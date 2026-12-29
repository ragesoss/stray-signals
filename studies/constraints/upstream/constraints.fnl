(local recorder (require :lib.recorder))
(local program (require :lib.program))
(local {: vec2} (require :lib.utils.math))
(local {: dimensions : srgb} (require :lib.utils.draw))
(local list (require :lib.utils.list))
(local {: repeat} (require :lib.utils.core))
(local noise (require :lib.utils.noise))
(import-macros {: class} :lib.utils.macros)

(class Branch #{:points [] :angle 0})

(fn ->pixel [p]
  (-> p (+ 0.5) (* (dimensions))))

(local constraints {})

;; {: configure : bounds : color : angle : segment-length : origin : screenshot-iterations : line-width}
(fn constraints.make [opts]
  (local M {})
  (local branches [(Branch.make {:points [(or opts.origin (vec2 0.0 0.0))]
                                 :angle (/ math.pi -3)})])
  (local bounds (or opts.bounds [(vec2 0 0) (vec2 0.5 0.5)]))

  (fn get-color [branchidx segidx branch]
    (if opts.color (opts.color branchidx segidx branch) (srgb 1)))

  (fn get-line-width [branchidx segidx branch]
    (if opts.line-width (opts.line-width branchidx segidx branch) 1))

  (fn get-angle [lastpoint branch]
    (if opts.angle (opts.angle lastpoint branch)
        (- (noise.simplex (* lastpoint 20)) 0.5)))

  (fn get-segment-length [branchidx branch]
    (if opts.segment-length (opts.segment-length branchidx branch) 0.008))

  (fn next-iteration []
    (local branches-copy (list.map #$ branches))
    (local gap 0.0)
    (local min (- (. bounds 1) (/ (. bounds 2) 2)))
    (local max (+ (. bounds 1) (/ (. bounds 2) 2)))
    (local closemin (+ min gap))
    (local closemax (- max gap))
    (each [branchidx branch (ipairs branches-copy)]
      (local lastpoint (or (list.last branch.points) (vec2)))
      (local angle-delta (get-angle lastpoint branch))
      (var branch-angle (+ branch.angle angle-delta))
      (lambda next-point []
        (local delta
               (-> branch-angle vec2 (: :bimap math.cos math.sin)
                   (* (get-segment-length branchidx branch))))
        (+ lastpoint delta))
      (var p (next-point))
      (when (<= p.y closemin.y)
        (set branch-angle -0.0)
        (set p (next-point)))
      (when (<= p.x closemin.x)
        (set branch-angle (/ math.pi -2))
        (set p (next-point)))
      (when (>= p.y closemax.y)
        (set branch-angle (- math.pi))
        (set p (next-point)))
      (when (>= p.x closemax.x)
        (set branch-angle (/ math.pi 2))
        (set p (next-point)))
      (when (and (> p.x min.x) (> p.y min.y) (< p.x max.x) (< p.y max.y))
        (when (noise.probable? 0.96)
          (local new-angle (- math.pi branch.angle angle-delta))
          (table.insert branches (branch.make {:points [p] :angle new-angle})))
        (set branch.angle branch-angle)
        (table.insert branch.points p))))

  (fn M.configure [t]
    (if (program.screenshoting?)
        (do
          (set t.window.msaa 8)
          (set t.window.width 3840)
          (set t.window.height 3840))
        (program.recording?)
        (do
          (set t.window.msaa 8)
          (set t.window.width 1920)
          (set t.window.height 1920))
        (do
          (set t.window.width 640)
          (set t.window.height 640)))
    (recorder.configure {:duration-seconds (-> opts.screenshot-iterations
                                               (or 200)
                                               (/ 60))})
    (when opts.configure (opts.configure t)))

  (fn M.load []
    (love.graphics.setBackgroundColor (: (or opts.background (srgb 0.1))
                                         :unpack))
    (love.math.setRandomSeed 0))

  (fn M.update [_dt]
    (if (program.screenshoting?)
        (repeat (or opts.screenshot-iterations 200) next-iteration)
        (next-iteration)))

  (fn M.draw []
    (each [branchidx branch (ipairs branches)]
      (var lastpoint nil)
      (each [segidx point (ipairs branch.points)]
        (local p (->pixel (point:copy)))
        (when lastpoint
          (love.graphics.setLineWidth (get-line-width branchidx segidx branch))
          (local c (get-color branchidx segidx branch))
          (love.graphics.setColor (c:unpack))
          (love.graphics.line lastpoint.x lastpoint.y p.x p.y))
        (set lastpoint p))))

  M)

constraints
