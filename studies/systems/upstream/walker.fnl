(local recorder (require :lib.recorder))
(local program (require :lib.program))
(import-macros {: class} :lib.utils.macros)

(local fullres false)
(local enable_antialiasing (or (program.capturing?) fullres))

(fn configure [t]
  (when enable_antialiasing
    (set t.window.msaa 8))
  (if (or (program.capturing?) fullres)
      (do
        (set t.window.width 3840)
        (set t.window.height 2880))
      (do
        (set t.window.width 640)
        (set t.window.height 480)))
  (recorder.configure {:duration-seconds 5}))

(local pkey #(.. $.x "," $.y))

(class walkman #{:grid (vec2)
                 :current-path []
                 :paths []
                 :visited {}
                 :unvisited []
                 :directions [(vec2 1 0) (vec2 0 1) (vec2 -1 0) (vec2 0 -1)]
                 :directions-priority nil
                 :in-bounds? nil})

(fn walkman.load [self]
  (local unvisited [])
  (for [y 1 self.grid.y]
    (for [x 1 self.grid.x]
      (table.insert unvisited (vec2 x y))))
  (set self.unvisited (noise.shuffle unvisited))
  (self:new-path))

(fn walkman.visited? [self p]
  (or (. self.visited (pkey p)) false))

(fn walkman.visit [self p]
  (tset self.visited (pkey p) true)
  (var break? false)
  (each [i up (ipairs self.unvisited) &until break?]
    (when (self:visited? up)
      (table.remove self.unvisited i)
      (set break? true))))

(fn walkman.next-unvisited-step [self p]
  (local dirs (self.directions-priority p (length self.current-path)
                                        (length self.paths)))
  (accumulate [nextpos nil _ diridx (ipairs dirs) &until nextpos]
    (let [dir (. self.directions diridx)
          np (+ p dir)]
      (when (and (not (self:visited? np)) (self:bounds-check np))
        np))))

(fn walkman.bounds-check [self p]
  (if self.in-bounds?
      (self.in-bounds? p (length self.current-path) (length self.paths))
      (p:inside-rect? (vec2 1) self.grid)))

(fn walkman.new-path [self]
  (let [np (. self.unvisited 1)]
    (when np
      (set self.current-path [np])
      (self:visit np)
      (table.insert self.paths self.current-path)
      np)))

(fn walkman.new-step [self]
  (local lastp (list.last self.current-path))
  (if lastp
      (self:next-unvisited-step lastp)
      (self:new-path)))

(fn walkman.next-step [self]
  (local lastp (list.last self.current-path))
  (local nextpos (self:next-unvisited-step lastp))
  (if nextpos
      (do
        (self:visit nextpos)
        (table.insert self.current-path nextpos)
        false)
      (core.nil? (self:new-path))))

(fn walkman.update [self opts]
  (local {: screenshot-steps : frame-steps} (or opts {}))
  (var frames (or frame-steps 25))
  (when (program.screenshoting?) (set frames (or screenshot-steps math.huge)))
  (var done? false)
  (for [_ 1 frames &until done?]
    (set done? (self:next-step))))

{: configure : walkman}
