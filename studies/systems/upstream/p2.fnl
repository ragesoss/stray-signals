(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.09))
;; (local colpipe1 (rgb 0.97 0.15 0.52))
;; (local colpipe2 (rgb 0.21 0.04 0.49))
(local colpipe1 (rgb 0.34 0.51 0.78))
(local colpipe2 (rgb 0.64 0.25 0.28))
(local colpipe3 colbg)
(local colpipe4 (rgb 0.64 0.61 0.68))

(local M {: configure})

(local grid (vec2 160))
(local walker (walkman.make {: grid}))
(var grid-size nil)

(fn directions-priority [p _pidx]
  (lambda rand [min max _]
    (local n (noise.simplex (* p 0.02)))
    (math.floor (core.scale n min max)))
  (noise.shuffle (list.make 4 #$) rand))

(fn M.load []
  (noise.set-seed 0)
  (love.graphics.setBackgroundColor (colbg:unpack))
  (set grid-size (/ (dimensions) walker.grid))
  (set walker.directions-priority directions-priority)
  (walker:load))

(fn M.update [_]
  (walker:update))

(fn M.draw []
  (each [traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (local path-len (length path))
    (each [pointidx p (ipairs path)]
      (local f (/ pointidx path-len))
      (local pos (* p grid-size))
      (when lastp
        (local w (* f (math.max grid-size.x grid-size.y) 0.5))
        (love.graphics.setLineWidth w)
        (local c1 (lerp colpipe2 colpipe1 f))
        (local c2 (lerp colpipe3 colpipe4 f))
        (local c (if (= (% traceidx 5) 0) c1 c2))
        (love.graphics.setColor (c:unpack))
        (love.graphics.line lastp.x lastp.y pos.x pos.y))
      (set lastp pos))))

M
