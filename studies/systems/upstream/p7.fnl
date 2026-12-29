(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.89 0.26 0.2))
(local colpipe1 (rgb 0.94 0.73 0.22))

(local M {: configure})

(local grid (vec2 80))
(local walker (walkman.make {: grid}))
(var grid-size nil)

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
  (walker:load))

(fn M.update [_]
  (walker:update))

(fn M.draw []
  (local w (* (math.max grid-size.x grid-size.y) 0.24))
  (love.graphics.setLineWidth w)
  (each [_traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (each [_pointidx p (ipairs path)]
      (local pos (- (* p grid-size) 20))
      (when lastp
        (local c colpipe1)
        (love.graphics.setColor (c:unpack))
        (for [_ 1 6]
          (local sp1
                 (vec2 (noise.random lastp.x (+ lastp.x w))
                       (noise.random lastp.y (+ lastp.y w))))
          (local sp2
                 (vec2 (noise.random pos.x (+ pos.x w))
                       (noise.random pos.y (+ pos.y w))))
          (love.graphics.line sp1.x sp1.y sp2.x sp2.y)))
      (set lastp pos))))

M
