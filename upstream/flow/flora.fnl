(local {: flow-config : flow-drawer} (require :art.flow.flow-config))
(local {: make-flow} (require :art.flow.flow))
(local program (require :lib.program))
(local recorder (require :lib.recorder))

(local scale 2)
(fn configure [t]
  (if (program.capturing?)
      (do
        (set t.window.msaa 16)
        (set t.window.width (* 1920 scale))
        (set t.window.height (* 1080 scale)))
      (do
        (set t.window.width 640)
        (set t.window.height 320)))
  (recorder.configure {:duration-seconds 8}))

(local pallete {:background (srgb 0.31 0.23 0.16)
                :vines (srgb 0.19 0.36 0.15)
                :vines-highlight (srgb 0.67 0.45 0.38)
                :flower (srgb 0.8 0.34 0.42)
                :flower-secondary (srgb 0.84 0.67 0.18)
                :flower-highlight (srgb 0.7 0.31 0.47)
                :flower-fade (srgb 0.54 0.24 0.2)
                :sepal (srgb 0.43 0.72 0.41)
                :sepal-highlight (srgb 0.73 0.92 0.86)
                :sepal-fade (srgb 0.23 0.42 0.31)})

(local vines-cfg
       (flow-config.make {:particles-count 14000
                          :max-segments-count 360
                          :screenshot-iterations 380
                          :record-skip-iterations 0
                          :cell-size (vec2 20)
                          :cell-vector (fn [self col row]
                                         (local n
                                                (/ (vec2 col row)
                                                   (self:grid-size)))
                                         (* (noise.simplex (* n 4 scale)) 2
                                            math.pi))}))

(local flower-particles-count 4000)
(local sepal-idx (math.floor (* flower-particles-count 0.1)))
(local stem-idx (+ sepal-idx 200))

(fn flower-point-position [_self index]
  (local dimens (dimensions))

  (fn within-bounds [size off]
    (local dd (* dimens size))
    (local offset (-> (- dimens dd) (* 0.5) (+ (* dimens off))))
    (-> dd
        (: :map-both #(love.math.random 0 $))
        (+ offset)))

  (if (< index sepal-idx) (within-bounds (vec2 0.3 0.05) (vec2 0 0.1))
      (< index stem-idx) (within-bounds (vec2 0.02 0.4) (vec2 0 0.18))
      (within-bounds (vec2 0.3 0.2) (vec2 0 -0.02))))

(fn flower-cell-vector [cfg col row]
  (local n (-> (vec2 col row)
               (/ (cfg:grid-size))
               (- 0.5)
               (: :map-x math.abs)))
  (local noiseoff (vec2 0 0.0))
  (local noise
         (-> (noise.simplex (* (+ n noiseoff) 5)) (- 0.5) (* 1.0 math.pi)))
  (local noiserelf (if (<= col (/ (. (cfg:grid-size) :x) 2)) (- math.pi noise)
                       noise))
  (* noiserelf 1))

(local flower-cfg
       (flow-config.make {:particles-count flower-particles-count
                          :max-segments-count 600
                          :screenshot-iterations 500
                          :record-skip-iterations 0
                          :point-position flower-point-position
                          :point-velocity (fn [_] (vec2 0 (noise.random)))
                          :cell-vector flower-cell-vector}))

(fn vines-drawer [traces]
  (flow-drawer.default-drawer traces
    {:color1 (fn [_ li]
               (if (= (% li 13) 0) pallete.vines-highlight pallete.vines))
     :color2 #pallete.background}))

(fn flower-drawer [traces]
  (flow-drawer.default-drawer traces
    {:color1 (fn [_ li]
               (if (< li sepal-idx)
                   (if (= (% li 11) 0) pallete.sepal-highlight pallete.sepal)
                   (< li stem-idx)
                   pallete.sepal
                   (= (% li 13) 0)
                   pallete.flower-highlight
                   (= (% li 8) 0)
                   pallete.flower-secondary
                   pallete.flower))
     :color2 (fn [_ li]
               (if (< li sepal-idx) pallete.sepal-fade pallete.flower-fade))}))

(local vines (make-flow vines-cfg vines-drawer {}))
(local flower (make-flow flower-cfg flower-drawer {}))

(fn runall [...]
  (local fns [...])
  (fn [x]
    (each [_ f (ipairs fns)] (f x))))

(fn load []
  (love.graphics.setBackgroundColor (pallete.background:unpack)))

{: configure
 :load (runall vines.load flower.load load)
 :update (runall vines.update flower.update)
 :draw (runall vines.draw flower.draw)}
