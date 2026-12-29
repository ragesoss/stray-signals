(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.06 0.06 0.09))
(local colbld1 (rgb 0.3))
(local colbld2 (rgb 0.2))
(local colacc1 (rgb 0.84 0.43 0.52))
(local colacc2 (rgb 0.43 0.52 0.84))
(local colacc3 (rgb 0.2))
(local colacc4 (rgb 0.28))
(local colacc5 (rgb 0.3 0.32 0.5))
(local colmoon1 (rgb 0.86))
(local colmoon2 (rgb 0.5))

(local M {: configure})

(local grid (* (vec2 1 0.75) 160))
(local walker (walkman.make {: grid}))
(var grid-size nil)

(local moonpos (* grid (vec2 0.7 0.1)))
(local moonradius (* grid.x 0.07))

(fn directions-priority [p _pidx]
  (lambda rand [min max _idx]
    (local h (noise.random 0.22 0.38))
    (local f (* grid.y h (core.sign (math.sin (* p.x (/ 30 grid.x))))))
    (local cut (- p.y (* grid.x 0.42) f))
    (lambda moon []
      (local m1 (- (p:distance-to moonpos) moonradius))
      (local m2 (- (p:distance-to (- moonpos (* (vec2 0.04 0.036) grid)))
                   moonradius))
      (< (math.max m1 (- m2)) 0))
    (local n (if (> cut 0)
                 (if (> p.y (* grid.y 0.85))
                     (noise.random-int min max)
                     1)
                 (moon)
                 (noise.random-int 1 3)
                 0))
    (math.floor n))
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
    (each [_pointidx p (ipairs path)]
      (local pos (- (* p grid-size) 20))
      (when lastp
        (local w (* (math.max grid-size.x grid-size.y) 0.5))
        (love.graphics.setLineWidth w)
        (local colr1 colacc5)
        (local colr2 (if (= (% traceidx 7) 0) colacc4 colacc3))
        (local colmoon (if (= (% traceidx 7) 0) colmoon2 colmoon1))
        (local m (- (p:distance-to moonpos) (+ moonradius 1)))
        (local c (if (< m 0) colmoon
                     (> p.y (* grid.y 0.94)) colr1
                     (> p.y (* grid.y 0.85)) colr2
                     (= (% traceidx 11) 2) colacc1
                     (= (% traceidx 17) 2) colacc2
                     (= (% traceidx 7) 1) colbld2
                     colbld1))
        (love.graphics.setColor (c:unpack))
        (love.graphics.line lastp.x lastp.y pos.x pos.y)
        (love.graphics.circle :fill lastp.x lastp.y (* w 0.5))
        (love.graphics.circle :fill pos.x pos.y (* w 0.5)))
      (set lastp pos))))

M
