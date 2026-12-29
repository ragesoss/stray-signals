(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.04 0.1 0.16))

(local colsun1 (rgb 0.96 0.27 0.39))
(local colsun2 (rgb 0.96 0.74 0.39))

(local colgreen1 (rgb 0.2 0.38 0.24))
(local colgreen2 (rgb 0.11 0.62 0.27))

(local colwater1 (rgb 0.2 0.49 0.74))
(local colwater2 (rgb 0.0 0.34 0.45))

(local M {: configure})

(local grid (* (vec2 1 0.75) 260))
(local walker (walkman.make {: grid}))
(var grid-size nil)

(local sunpos (* grid (vec2 0.72 0.15)))
(local sunradius (* grid.x 0.14))

(fn directions-priority [p _pidx]
  (lambda rand [_min _max _idx]
    (local cut (- p.y (* grid.y 0.4) (* 6 (math.sin (- (* p.x 0.03) math.pi)))))
    (local n (noise.simplex (* p 0.06)))
    (local d (p:distance-to sunpos))
    (if (< cut 0) (if (< d sunradius) 1 0)
        (< n 0.25) 4
        (< n 0.5) 3
        (< n 0.75) 2
        1))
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
  (each [_traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (local startp (. path 1))
    (local path-len (length path))
    (each [pointidx p (ipairs path)]
      (local pos (- (* p grid-size) 20))
      (when lastp
        (local w (* (math.max grid-size.x grid-size.y) 0.5))
        (love.graphics.setLineWidth w)
        (local f (/ pointidx path-len))
        (local cgreen (lerp colgreen2 colgreen1 f))
        (local csun (lerp colsun1 colsun2 f))
        (local cwater (lerp colwater2 colwater1 f))
        (local c (if (< (p:distance-to sunpos) (+ sunradius 2)) csun
                     (> (- startp.y -4 (* 0.1 startp.x)) (* grid.y 0.92)) cwater
                     (> startp.y (* grid.y 0.7)) cgreen
                     (> startp.y (* grid.y 0.6)) cgreen
                     (> startp.y (* grid.y 0.5)) cwater
                     cgreen))
        (love.graphics.setColor (c:unpack))
        (love.graphics.line lastp.x lastp.y pos.x pos.y)
        (love.graphics.circle :fill lastp.x lastp.y (* w 0.5))
        (love.graphics.circle :fill pos.x pos.y (* w 0.5)))
      (set lastp pos))))

M
