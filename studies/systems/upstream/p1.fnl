(local program (require :lib.program))
(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local M {: configure})

(local colbg (rgb 0))

(local grid (vec2 200))
(local walker (walkman.make {: grid}))
(var grid-size nil)

;; (fn directions-priority [_p _pidx]
;;   (noise.shuffle (list.make 4 #$)))

;; (fn directions-priority [p _pidx]
;;   (lambda rand [min max idx]
;;     (local dir (. walker.directions idx))
;;     (local n (noise.perlin (* (+ p dir) 0.08)))
;;     (math.floor (core.scale n min max)))
;;   (noise.shuffle (list.make 4 #$) rand))

;; (fn directions-priority [p _pidx]
;;   (lambda rand [min max idx]
;;     (local dir (. walker.directions idx))
;;     (local n (noise.simplex (* (+ p dir) 0.02)))
;;     (math.floor (core.scale n min max)))
;;   (noise.shuffle (list.make 4 #$) rand))

;; (fn in-bounds? [p _pidx _tidx]
;;   (local square (* grid 0.5))
;;   (local start (. walker.current-path 1))
;;   (if (< (start:distance-to square) 20)
;;       (inside-rect? p (- square 15) (+ square 15))
;;       (inside-rect? p (vec2 1) walker.grid)))

(fn directions-priority [p _pidx]
  (lambda rand [min max _]
    (local n (noise.perlin (* p 0.1)))
    (math.floor (core.scale n min max)))
  (noise.shuffle (list.make 4 #$) rand))

(fn M.load []
  (noise.set-seed 0)
  (love.graphics.setBackgroundColor (colbg:unpack))
  (set grid-size (/ (dimensions) walker.grid))
  (set walker.directions-priority directions-priority)
  ;; (set walker.in-bounds? in-bounds?)
  (walker:load))

(fn M.update [_]
  (walker:update))

(fn M.draw []
  (love.graphics.setLineWidth (* (math.max grid-size.x grid-size.y) 0.5))
  (each [traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (local tf (% traceidx 2))
    (local path-len (length path))
    (each [pointidx p (ipairs path)]
      (local pos (* p grid-size))
      (when lastp
        (local pf (/ pointidx path-len))
        (var c (rgb tf pf 0.5))
        (set c (* c pf))
        (set c.w 1)
        (local w (* pf grid-size.x 0.4))
        (love.graphics.setLineWidth w)
        (love.graphics.setColor (c:unpack))
        (love.graphics.line lastp.x lastp.y pos.x pos.y)
        (love.graphics.circle :fill pos.x pos.y (* w 0.5)))
      (set lastp pos))))

M
