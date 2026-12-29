(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.1))
(local colpipe1 (rgb 0.9))
(local colpipe2 (rgb 0.92 0.16 0.3))

(local M {: configure})

(local grid (* (vec2 1 0.75) 160))
(local walker (walkman.make {: grid}))
(var grid-size nil)

(fn directions-priority [_p _pidx]
  (noise.shuffle (list.make 4 #$)))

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
  (love.graphics.setLineWidth 4)
  (each [traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (local path-len (length path))
    (each [pointidx p (ipairs path)]
      (local f (/ pointidx path-len))
      (local pos (* p grid-size))
      (when lastp
        (local c (if (= (% traceidx 5) 0)
                     (lerp colpipe2 colbg (* f 0.5))
                     (lerp colpipe1 colbg f)))
        (love.graphics.setColor (c:unpack))
        (love.graphics.circle :fill lastp.x lastp.y (* w 0.84)))
      (set lastp pos))))

M
