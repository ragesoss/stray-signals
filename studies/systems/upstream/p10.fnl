(import-macros {: class} :lib.utils.macros)
(local {: configure : walkman} (require :art.walker.walker))

(local colbg (rgb 0.82 0.67 0.51))
(local colpipe1 (lerp colbg (rgb 0) 0.5))
(local colpipe2 (rgb 0))
(local colpipe3 (lerp colbg (rgb 0) 0.7))
(local colpipe4 colpipe3)

(local M {: configure})

(local grid (* (vec2 1 0.75) (vec2 144)))
(local walker (walkman.make {: grid}))
(var grid-size nil)

;; 2,3 = not prime because I said so
(fn primeish? [n]
  (if (or (= n 1) (= (% n 2) 0) (= (% n 3) 0))
      false
      (do
        (var primeish? true)
        (for [i 5 (math.sqrt n) 6 &until (not primeish?)]
          (when (or (= (% n i) 0) (= (% n (+ i 2)) 0))
            (set primeish? false)))
        primeish?)))

(fn directions-priority [p _pidx]
  (lambda rand [_min _max _]
    (if (primeish? p.x) 2
        (primeish? p.y) 4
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
  (each [traceidx path (ipairs walker.paths)]
    (var lastp nil)
    (local path-len (length path))
    (each [pointidx p (ipairs path)]
      (local f (/ pointidx path-len))
      (local pos (* (- p 0.5) grid-size))
      (when lastp
        (local w (* f (math.max grid-size.x grid-size.y) 0.5))
        (love.graphics.setLineWidth w)
        (local c1 (lerp colpipe2 colpipe1 f))
        (local c2 (lerp colpipe3 colpipe4 f))
        (local c (if (= (% traceidx 5) 0) c1 c2))
        (love.graphics.setColor (c:unpack))
        (love.graphics.circle :fill lastp.x lastp.y (/ w 2))
        (love.graphics.circle :fill pos.x pos.y (/ w 2))
        (love.graphics.line lastp.x lastp.y pos.x pos.y))
      (set lastp pos))))

M
