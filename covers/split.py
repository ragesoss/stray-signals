"""Expose the editable layers of the Far afield browser graph for evaluation."""
from hashlib import sha256
import json
from pathlib import Path
import sys

import onnx
from onnx import helper, numpy_helper, TensorProto


SOURCE_HASH = 'd2988e22ef1bb11f610a355b197366e0e6f60c4b1042525858a741e2c26024ea'


def info(name, shape):
    return helper.make_tensor_value_info(name, TensorProto.FLOAT, shape)


def split(source, out):
    if sha256(source.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError('Expected the Far afield 1,000 kimg ONNX export')
    model = onnx.load(source)
    graph = model.graph
    nodes = list(graph.node)
    arrays = {x.name: x for x in graph.initializer}
    inputs = [graph.input[0]]
    sizes = {}
    out.mkdir(exist_ok=True, parents=True)
    with (out / 'brushes.bin').open('wb') as file:
        for layer in (8, 32, 128, 256, 'rgb'):
            block = '256.torgb' if layer == 'rgb' else str(layer) + '.conv1'
            name = 'g.synthesis.b' + block + '.weight'
            tensor = arrays[name if layer == 'rgb' else name + '.half']
            kernel = numpy_helper.to_array(tensor)
            key = 'k' + str(layer)
            sizes[key] = list(kernel.shape)
            kernel.astype('<f2').tofile(file)
            idx = next(i for i, n in enumerate(nodes)
                       if n.op_type == 'Conv' and n.input[1] == name)
            nodes[idx].input[1] = key
            inputs.append(info(key, kernel.shape))
            if layer == 'rgb':
                continue
            # The original MatMul constants are valid only for unbent weights.
            # engine.js supplies the transposed sums of squares after each edit.
            power = nodes[idx - 10]
            factor = power.input[1]
            values = arrays.get(factor, arrays.get(factor + '.half'))
            if power.op_type != 'MatMul' or list(values.dims) != list(kernel.shape[:2]):
                raise ValueError(f'Unexpected demodulator in {block}')
            power.input[1] = 'p' + str(layer)
            inputs.append(info(power.input[1], kernel.shape[:2]))
    (out / 'kernels.json').write_text(json.dumps(sizes, separators=(',', ':')))

    # The last convolution needs the feature map, squared styles, RGB styles
    # and RGB skip connection. Keep them across changes to just the final layer.
    bridge = [
        info('/Mul_64_output_0', [1, 64, 256, 256]),
        info('/Mul_65_output_0', [1, 64]),
        info('/Unsqueeze_65_output_0', [1, 64, 1, 1]),
        info('/ConvTranspose_11_output_0', [1, 3, 256, 256]),
    ]

    def part(path, outputs, stops):
        need = {v.name for v in outputs}
        halt = {v.name for v in stops}
        used = []
        for node in reversed(nodes):
            if (set(node.output) & need) - halt:
                need.update(node.input)
                used.append(node)
        graph = helper.make_graph(used[::-1], path,
                                  [v for v in inputs + stops if v.name in need],
                                  outputs, [v for k, v in arrays.items() if k in need])
        result = helper.make_model(graph, opset_imports=list(model.opset_import),
                                   ir_version=model.ir_version)
        onnx.checker.check_model(result)
        onnx.save(result, out / path)

    part('field.onnx', bridge, [])
    part('ink.onnx', list(graph.output), bridge)


if __name__ == '__main__':
    split(Path(sys.argv[1]), Path(sys.argv[2]))
