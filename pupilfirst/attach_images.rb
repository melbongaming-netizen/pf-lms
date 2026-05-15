require 'base64'
require 'tempfile'

def attach_image_to_target(target_id, caption, base64_data)
  t = Target.find(target_id)
  tv = t.current_target_version
  
  # create the image block
  cb = ContentBlock.create!(
    block_type: 'image',
    content: { 'caption' => caption, 'width' => 'Auto' },
    sort_index: t.current_content_blocks.count,
    target_version: tv
  )
  
  # attach file
  tempfile = Tempfile.new(['image', '.png'])
  tempfile.binmode
  tempfile.write(Base64.decode64(base64_data))
  tempfile.rewind
  
  cb.file.attach(
    io: tempfile,
    filename: "image_#{target_id}.png",
    content_type: 'image/png'
  )
  puts "Attached image to target #{target_id}"
end

