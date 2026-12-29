(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.07 0.45 0.27))
(local colpipe1 (rgb 0.15 0.66 0.34))
(local colpipe2 (rgb 0.79 0.59 0.38))
(local colpipe3 (rgb 0.96 0.96 0.93))

(local M {: configure})

(local grid (* (vec2 1 0.75) (vec2 120)))
(local walker (walkman.make {: grid}))
(var grid-size nil)

(fn directions-priority [p _pidx]
  (lambda rand [min max _]
    (local n (noise.perlin (* p 0.1)))
    (if (<= p.y 10) 4
        (math.floor (core.scale n min max))))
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
    (each [_pointidx p (ipairs path)]
      (local pos (* (- p 0.5) grid-size))
      (when lastp
        (local w (* (math.max grid-size.x grid-size.y) 0.5))
        (love.graphics.setLineWidth w)
        (local c (if (> path-len 6) (if (= (% traceidx 5) 0) colbg colpipe1)
                     (< p.y 8) colpipe2
                     (= (% traceidx 5) 0) colpipe3
                     colpipe2))
        (love.graphics.setColor (c:unpack))
        (love.graphics.line lastp.x lastp.y pos.x pos.y))
      (set lastp pos))))

M
