(import-macros {: class} :lib.utils.macros)

(class point #{:position (vec2) :velocity (vec2) :id 0})

(class flow-field #{:force #0.06
                    :max-speed #1.0
                    :wrap-around false
                    :grid-size (vec2)
                    :dimensions (vec2)
                    :initializer #(vec2 $1 $2)
                    :vectors []})

(fn flow-field.initialize [self]
  (local vectors
         (list.make self.grid-size.y
                    (fn [y]
                      (list.make self.grid-size.x #(self.initializer $ y)))))
  (set self.vectors vectors))

(fn flow-field.cell-index [self p]
  (local cell-size (/ self.dimensions self.grid-size))
  (+ (-> (/ p cell-size) (: :floor)) 1))

(fn flow-field.apply [self points dt on-each-point]
  (each [index p (ipairs points)]
    (local idx (self:cell-index p.position))
    (local angle (?. self.vectors idx.y idx.x))
    (when (core.not-nil? angle)
      (let [delta (-> (vec2 angle) (: :bimap math.cos math.sin)
                      (* (self.force index p)))
            max (self.max-speed index p)]
        (set p.velocity (+ p.velocity (* delta dt)))
        (when (> (p.velocity:length) max)
          (set p.velocity (* (p.velocity:normalized) max))))
      (set p.position (+ p.position (* p.velocity dt)))
      (when self.wrap-around
        (set p.position (% p.position self.dimensions))
        (when (< p.position.x 0)
          (set p.position.x (+ p.position.x (- self.dimensions.x 1))))
        (when (< p.position.y 0)
          (set p.position.y (+ p.position.y (- self.dimensions.y 1)))))
      (on-each-point index p))))

{: flow-field : point}
