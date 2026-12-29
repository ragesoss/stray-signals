(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.14 0.04 0.08))
(local colpipe1 (rgb 0.93 0.81 0.77))
(local colpipe2 colbg)
(local colpipe3 colbg)
(local colpipe4 (rgb 0.65 0.07 0.0))

(local M {: configure})

(local grid (vec2 160))
(local walker (walkman.make {: grid}))
(var grid-size nil)

(fn directions-priority [p _pidx]
  (lambda rand [min max _]
    (local n (* 1.72 (noise.perlin (* p 0.05))))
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
  (local w (* (math.max grid-size.x grid-size.y) 0.5))
  (love.graphics.setLineWidth w)
  (each [traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (local path-len (length path))
    (each [pointidx p (ipairs path)]
      (local f (/ pointidx path-len))
      (local pos (- (* p grid-size) (vec2 20 10)))
      (when lastp
        (local c1 (lerp colpipe1 colpipe2 f))
        (local c2 (lerp colpipe3 colpipe4 f))
        (local c (if (= (% traceidx 5) 0) c1 c2))
        (love.graphics.setColor (c:unpack))
        (love.graphics.line lastp.x lastp.y pos.x pos.y)
        (love.graphics.circle :fill lastp.x lastp.y (* w 0.5))
        (love.graphics.circle :fill pos.x pos.y (* w 0.5)))
      (set lastp pos))))

M
