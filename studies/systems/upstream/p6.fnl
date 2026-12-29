(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.14 0.27 0.47))
(local colpipe1 (rgb 1))
(local colpipe2 (lerp colbg (rgb 1) 0.3))
(local colpipe4 (rgb 0.62))
(local colpipe3 (lerp colbg (rgb 1) 0.2))

(local M {: configure})

(local grid (vec2 240))
(local walker (walkman.make {: grid}))
(var grid-size nil)

(fn directions-priority [p _pidx]
  (lambda rand [_min _max _]
    (local n (+ 0.1 (noise.perlin (* p 0.09))))
    (if (> n 0.4) 1
        (> n 0.2) 2
        4))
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
  (local w 2)
  (love.graphics.setLineWidth w)
  (each [traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (local path-len (length path))
    (each [pointidx p (ipairs path)]
      (local f (/ pointidx path-len))
      (local pos (- (* p grid-size) (vec2 10 5)))
      (when lastp
        (local c1 (: (lerp colpipe1 colpipe2 f) :copy))
        (local c2 (: (lerp colpipe3 colpipe4 f) :copy))
        (set c2.w (- 1 f))
        (local c (if (= (% traceidx 5) 0) c1 c2))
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
