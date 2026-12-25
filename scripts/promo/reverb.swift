// Runs a sound through Klevgrand's Revolv, fully wet, with one of its factory
// spaces: swift reverb.swift in.wav out.wav "05_Large Halls/00_Church 2 8M U87 4,6s"
import AVFoundation
import AppKit

func fail(_ message: String) -> Never {
	FileHandle.standardError.write(Data((message + "\n").utf8))
	exit(1)
}
func check(_ status: OSStatus, _ step: String) {
	if status != noErr { fail("Revolv failed to \(step) (\(status))") }
}
func code(_ text: String) -> OSType {
	text.utf8.reduce(0) { $0 << 8 | OSType($1) }
}

// The plugin expects an app around it.
_ = NSApplication.shared
let arguments = CommandLine.arguments
guard arguments.count == 4 else { fail("Usage: in.wav out.wav space") }
let source = try AVAudioFile(forReading: URL(fileURLWithPath: arguments[1]))
let format = source.processingFormat
let input = AVAudioPCMBuffer(
	pcmFormat: format, frameCapacity: AVAudioFrameCount(source.length))!
try source.read(into: input)

var description = AudioComponentDescription(
	componentType: code("aufx"), componentSubType: code("Glic"),
	componentManufacturer: code("Klev"), componentFlags: 0, componentFlagsMask: 0)
guard let component = AudioComponentFindNext(nil, &description) else {
	fail("Revolv isn't installed. It makes the reverb for the opening swell.")
}
var instance: AudioUnit?
check(AudioComponentInstanceNew(component, &instance), "open")
let unit = instance!
let block: UInt32 = 512
var stream = format.streamDescription.pointee
let streamSize = UInt32(MemoryLayout<AudioStreamBasicDescription>.size)
for scope in [kAudioUnitScope_Input, kAudioUnitScope_Output] {
	check(
		AudioUnitSetProperty(
			unit, kAudioUnitProperty_StreamFormat, scope, 0, &stream, streamSize),
		"take this sample rate")
}
var maximum = block
AudioUnitSetProperty(
	unit, kAudioUnitProperty_MaximumFramesPerSlice, kAudioUnitScope_Global, 0,
	&maximum, 4)
var position = -48000
var callback = AURenderCallbackStruct(
	inputProc: { _, _, _, _, count, buffers in
		let list = UnsafeMutableAudioBufferListPointer(buffers!)
		for (channel, buffer) in list.enumerated() {
			let samples = buffer.mData!.assumingMemoryBound(to: Float.self)
			for i in 0..<Int(count) {
				let at = position + i
				samples[i] =
					at >= 0 && at < Int(input.frameLength)
					? input.floatChannelData![channel][at] : 0
			}
		}
		return noErr
	}, inputProcRefCon: nil)
check(
	AudioUnitSetProperty(
		unit, kAudioUnitProperty_SetRenderCallback, kAudioUnitScope_Input, 0,
		&callback, UInt32(MemoryLayout<AURenderCallbackStruct>.size)),
	"take the sound")
check(AudioUnitInitialize(unit), "start")

// A preset file is a short header, then the plugin's own saved state.
let preset = URL(
	fileURLWithPath:
		"/Library/Application Support/Klevgrand/Revolv/Factory Presets/\(arguments[3]).eoot"
)
guard let saved = try? Data(contentsOf: preset) else {
	fail("Revolv has no space called \(arguments[3])")
}
var current: Unmanaged<CFPropertyList>?
var currentSize = UInt32(MemoryLayout<CFPropertyList>.size)
check(
	AudioUnitGetProperty(
		unit, kAudioUnitProperty_ClassInfo, kAudioUnitScope_Global, 0, &current,
		&currentSize), "read its state")
var state = current!.takeRetainedValue() as! [String: Any]
state["jucePluginState"] = saved.dropFirst(16) + Data(count: 8)
state["data"] = nil
var next = Unmanaged.passRetained(state as CFPropertyList)
check(
	AudioUnitSetProperty(
		unit, kAudioUnitProperty_ClassInfo, kAudioUnitScope_Global, 0, &next,
		UInt32(MemoryLayout<CFPropertyList>.size)), "load the space")
let mix: AudioUnitParameterID = 77372
check(AudioUnitSetParameter(unit, mix, kAudioUnitScope_Global, 0, 1, 0), "mix")
// The space loads in the background.
RunLoop.main.run(until: Date().addingTimeInterval(2))

let tail = 4 * Int(format.sampleRate)
let output = AVAudioPCMBuffer(
	pcmFormat: format, frameCapacity: input.frameLength + AVAudioFrameCount(tail))!
let slice = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: block)!
var time = AudioTimeStamp()
time.mFlags = .sampleTimeValid
while position < Int(output.frameCapacity) {
	slice.frameLength = block
	var flags = AudioUnitRenderActionFlags()
	check(
		AudioUnitRender(
			unit, &flags, &time, 0, block, slice.mutableAudioBufferList), "play")
	for i in 0..<Int(block) {
		let at = position + i
		if at < 0 || at >= Int(output.frameCapacity) { continue }
		for channel in 0..<Int(format.channelCount) {
			output.floatChannelData![channel][at] = slice.floatChannelData![channel][i]
		}
	}
	position += Int(block)
	time.mSampleTime += Double(block)
}
output.frameLength = output.frameCapacity
let result = try AVAudioFile(
	forWriting: URL(fileURLWithPath: arguments[2]), settings: format.settings)
try result.write(from: output)
